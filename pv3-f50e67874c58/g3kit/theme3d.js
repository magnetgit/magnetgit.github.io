/* 산 테마를 모든 3D 게임에 입히는 공통 층(상점 테마 32종: 사는 테마·보상 테마·색 테마).
   게임 코드는 건드리지 않습니다. three.js 의 그리기 함수에 끼어들어 게임의 3D 장면(scene)을 알아낸 뒤,
   테마 묶음(그룹) 하나만 장면에 더합니다: 하늘, 판 바깥 바닥, 판 바깥 소품, 떠다니는 효과, 은은한 빛.
   - 카드·공·돌·판 같은 게임 물건과 게임이 만든 물체는 하나도 바꾸지 않습니다(바닥은 게임 바닥 위에 한 겹 덧그림).
   - 산 사람 자기 화면에서만 보입니다: 로그인한 사람의 장착 테마(profiles.eq_theme)를 읽습니다.
     미리보기에서는 주소에 ?theme=sakura / winter / g3pub 처럼 테마 이름을 붙여 사지 않고 볼 수 있고, ?theme=off 로 끕니다.
   - 쉬는 화면에서 다시 그리지 않는 게임도 효과가 움직이도록, 게임이 한동안 안 그리면 마지막 장면을 초당 30장 이하로 다시 그립니다.
     휴대폰 절전(움직임 줄이기)을 켠 사람은 움직이지 않는 한 장만 보입니다. 탭을 숨기면 멈춥니다.
   - 번쩍이는 효과는 없습니다. 빛은 4초 이상에 걸쳐 천천히만 바뀝니다.
   쓰는 법: g3kit/gpu.js 가 이 파일을 불러옵니다(골프는 페이지에서 직접). window.G3TH3D.set("winter") 로 바로 바꿀 수 있습니다. */
(function(){
"use strict";
if(window.G3TH3D) return;
var N=window.G3NET||{},Q=N.Q||new URLSearchParams(location.search),PV=!!N.PV;
var GAME=window.G3TH3D_GAME||(location.pathname.match(/\/([a-z0-9]+)\/(?:index\.html)?$/)||[])[1]||"";   /* 라운지는 loungeth.js 가 "lounge" 로 알려 줌 */
if(GAME==="yacht") return;   /* 요트는 자기 테마 배경(theme.js)을 이미 씀 */
var RM=false;try{RM=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
var GPU=window.G3GPU||{soft:false};
var MOB=Math.min(innerWidth,innerHeight)<600||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

/* 게임별 손질: back = 3D 가 카드 놀이 뒤 탁자 배경뿐인 게임(바닥 대신 탁자 가장자리 장식), ground=false 바닥을 덮지 않음,
   props=false 소품 없음, sky=false 게임 하늘 유지, fly=false 하늘을 나는 것 없음, avoid = 소품이 가리면 안 되는 HTML 영역(선택자), fx = 효과 양 배율 */
var PROF={
  golf:{ground:false,props:false,sky:false,fx:.8},
  freecell:{back:true,avoid:"#board,.fc-board,#tab,#tableau,#cols"},
  spider:{back:true,avoid:"#board,#tab,#tableau,#cols"},
  klondike:{back:true,avoid:"#board"},
  crossword:{back:true,avoid:"#area"},
  mines:{back:true,avoid:"#board,#grid,.mn-grid"},
  quiz:{back:true,avoid:"#qBox,#q,.qz-card"},
  plane:{ground:false,props:false,sky:false,fly:false,fx:.5},   /* 집 안을 날아가는 게임: 집과 하늘은 맵 그대로, 효과만 */
  board:{ground:false,props:false,sky:false,fly:false,fx:.4},   /* 산을 내려가는 게임: 산과 하늘은 맵 그대로, 효과만 옅게 */
  baseball:{ground:false,props:false,sky:false,fly:false,fx:.4},   /* 야구장: 구장과 하늘은 맵 그대로, 효과만 옅게 */
  pinball:{ground:false,props:false,sky:false,fly:false,fx:.4},   /* 야시장 골목의 핀볼 기계: 골목과 밤하늘은 맵 그대로, 효과만 옅게 */
  snowdef:{ground:false,props:false,sky:false,fly:false,fx:.4},   /* 설산 고개 전장: 땅·하늘은 맵 그대로(길과 자리가 보여야 함), 효과만 옅게 */
  hills:{ground:false,props:false,sky:false,fx:.6},   /* 옆으로 달리는 게임: 카메라가 계속 움직여 바닥·소품·하늘은 두지 않고 효과만 */
  archery:{ground:false,props:false,sky:false,fly:false,fx:.5},   /* 바깥 양궁장: 잔디밭과 노을 하늘은 맵 그대로, 효과만 옅게 */
  bowling:{fx:.7},curling:{fx:.7},darts:{ground:false},
  mage:{ground:false,props:false,fly:false},   /* 넓은 맵을 걸어 다니는 게임: 테마 바닥이 캐릭터를 잘 안 따라와 보여 맵 고유 바닥을 쓰고, 소품도 두지 않음(효과만). 위에서 내려다봐 하늘이 없으니 하늘을 나는 것(용·마녀…)도 띄우지 않음: 땅 위를 나는 것처럼 보여 몹·마법과 헷갈림 */
  lounge:{no3d:true}   /* 라운지 첫 화면은 3D 대신 원래 테마 그림(yacht/theme.js 장면)을 씀: loungeth.js */
};
var PF=PROF[GAME]||{};

/* ── 테마 정의 ── 색은 sRGB 글자. sky: 위·가운데·지평선, hz 는 바닥이 멀어지며 녹아드는 색.
   gr: 바닥 무늬(t 종류와 색), props: 소품 [종류, 비율], pc: 소품 색, fx: 떠다니는 효과(kind petal 꽃잎·잎·종이, snow 눈·물보라·김, mote 빛 알갱이, bubble 물방울)
   neb: 하늘의 은은한 성운(세기, 색 둘). 모두 천천히만 움직이고 번쩍이지 않음. */
var THEMES={
  sakura:{n:"벚꽃 바람",sig:["bigsakura","pond"],gust:1,sky:["#9fd3ff","#ffe1ec","#fff3e6"],hz:"#f6e4e4",sun:[.55,.35,"#fff6d8"],stars:0,
    hemi:["#ffd6e6","#a7d89a",.30],fx:{kind:"petal",n:150,col:["#ffc2d8","#ffd9e6","#ffb0cb"],fall:1,sp:.55},
    gr:{t:"grass",seed:7,base:"#86c46f",bl:["#79b863","#93cf7b","#a3d889","#6fae5c"],fl:34,flc:["#ffffff","#fff2a6","#ffd6e8"],pet:70,petc:["#ffc6da","#ffdbe8"]},
    props:[["tree",3],["lantern",1],["bush",2]]},
  winter:{n:"겨울 눈밤",sig:["cabin"],fly:["santa"],sky:["#070d24","#17285a","#3b5288"],hz:"#2c3d6a",moon:[.62,.42,"#fff7e0"],stars:1,
    hemi:["#a9c1ff","#ffffff",.26],fx:{kind:"snow",n:190,col:["#ffffff","#e8f0ff"],fall:1,sp:.32},
    gr:{t:"snow",seed:11,rough:.75},props:[["pine",3],["snowman",1],["lamp",1]]},
  cave:{n:"수정 동굴",sky:["#05030c","#120a26","#1d1238"],hz:"#160f2a",stars:.5,
    hemi:["#8a6bff","#25d7c7",.30],fx:{kind:"mote",n:110,col:["#7ef5e6","#c6a8ff","#9fdcff"],fall:-1,sp:.16},
    gr:{t:"veins",seed:23,base:"#241d33",sp:"150,130,200",blob:"60,45,90",vc:["#3ff0dc","#b48cff"],vd:"#14101f",pulse:1},
    props:[["crystal",3],["spire",2],["crystal2",1]]},

  spring:{n:"봄 들판",sig:["cottage"],fly:["butterflies"],sky:["#6fb8ff","#c9e8ff","#f2f8e4"],hz:"#d6eac4",sun:[.3,.55,"#fff8d0"],
    hemi:["#eaf6ff","#9fd08a",.32],fx:{kind:"petal",n:110,col:["#ffffff","#fff1a0","#ffd6e8","#d8ccff"],fall:1,sp:.42,sz:.75,wind:.25},
    gr:{t:"grass",seed:31,base:"#8dcc6c",bl:["#80c160","#9ad67a","#aee08c","#74b558"],fl:70,flc:["#ffffff","#ffe27a","#ff9ec7","#b9a2ff"],pet:0},
    pc:{leaf:["#6fbf55","#82cc62","#5aa947","#94d670","#79c45c"],bush:["#5fae4c","#72bd5a"],fl:["#ffffff","#ff9ec7","#ffe27a"]},
    props:[["tree",2],["flowerbush",2],["fence",1]]},
  summer:{n:"한여름 바다",sig:["beachset"],fly:["gulls"],sky:["#2f97ff","#a4dbff","#eaf8ff"],hz:"#eedfb8",sun:[.15,.62,"#fff6c8"],
    hemi:["#d2ecff","#f0d9a8",.34],fx:{kind:"mote",n:60,col:["#ffffff","#fff4c0"],fall:-.15,sp:.18,sz:.55},
    gr:{t:"sand",seed:37,base:"#edd8a4",gc:["#e2c98f","#f6e6bd","#d9bd80"],sh:16,shc:["#fff3e0","#f6c2a8","#ffe2c4"]},
    pc:{c1:"#ff5a5a",c2:"#ffffff"},props:[["palm",2],["parasol",2],["sandcastle",1]]},
  autumn:{n:"가을 단풍",sig:["ginkgo","leafpile"],fly:["geese"],gust:1,sky:["#79abe0","#f6d6a4","#ffe6c0"],hz:"#e6c495",sun:[.7,.25,"#ffd9a0"],
    hemi:["#ffe0b8","#b0683a",.32],fx:{kind:"petal",n:100,col:["#e8572a","#f29b30","#c93a1f","#f5c143"],fall:1,sp:.48,sz:1.45,wind:.35},
    gr:{t:"grass",seed:41,base:"#9a8a4c",bl:["#8c7c40","#a8975a","#b3a060","#7d6f38"],fl:0,pet:0,lv:150,lvc:["#e8572a","#f29b30","#c93a1f","#f5c143","#a8431c"]},
    pc:{leaf:["#e8572a","#f29b30","#d2402a","#f5c143","#e07a2a"],trunk:"#5a3a26",bush:["#b8552a","#d2803a"],fl:["#f5c143","#e8572a","#ffd27a"],light:"#ffb75a"},
    props:[["tree",3],["bush",2],["lamp",1]]},
  halloween:{n:"할로윈 밤",sig:["house","ghost"],fly:["witch","bats"],sky:["#0e0820","#331a46","#552838"],hz:"#24182a",moon:[.6,.36,"#ffe9b0"],stars:.6,
    hemi:["#9a7bd6","#3a2a20",.28],fx:{kind:"mote",n:80,col:["#ff9a2a","#b07bff","#8dff9a"],fall:-.25,sp:.12},
    gr:{t:"soil",seed:43,base:"#2a2230",spc:["#3a3040","#1e1826","#4a3a3a"],tf:"#4a5a2e",lv:30,lvc:["#6a3a1e","#8a4a22"]},
    pc:{trunk:"#2e2530",stone:"#77748a"},props:[["pumpkin",2],["deadtree",2],["grave",2]]},
  ocean:{n:"파도치는 바다",sig:["sailboat"],fly:["gulls"],sky:["#46679e","#ffc896","#ffe3c0"],hz:"#9fb0b0",sun:[.5,.06,"#ffd49a"],
    hemi:["#ffd9b0","#4a7a90",.32],fx:{kind:"snow",n:80,col:["#ffffff","#e6f6ff"],fall:.5,sp:.35,sz:.75,wind:.6},
    gr:{t:"sand",seed:47,base:"#c7b289",gc:["#b9a37a","#d6c29a","#a8946c"],wet:1,sh:10,shc:["#fff3e0","#e8d8c8"]},
    pc:{rock:["#6e6a66","#5c5955","#827d77"]},props:[["lighthouse",1],["boulder",3]]},
  casino:{n:"로열 카지노",sig:["roulette"],sky:["#160408","#420c14","#621a1e"],hz:"#360a10",
    hemi:["#ffd28a","#6a1020",.30],fx:{kind:"petal",n:60,col:["#ffd45a","#e9b32a","#ffffff","#d63b3b"],fall:1,sp:.32,sz:.65},
    gr:{t:"carpet",seed:53,base:"#5a0f1a",pc:"#c99a3a",dot:"#e8c25a"},
    pc:{metal:"#b8902e",light:"#ffd27a",chips:["#d63b3b","#2c6fd6","#1f9e5a","#e9b32a","#222222","#f4f1ea"]},props:[["slot",2],["chips",2],["lamp",1]]},
  deep:{n:"햇살 비치는 바닷속",sig:["wreck","chest"],fly:["fish","turtle"],sky:["#8ae6ff","#1f8fb8","#0b4a6e"],hz:"#185a72",sun:[.4,.92,"#e8ffff"],
    hemi:["#a8f0ff","#2a5a60",.38],fx:{kind:"bubble",n:70,col:["#e6fbff","#c4f0ff"],fall:-1,sp:.38},
    gr:{t:"sand",seed:59,base:"#cdbf8c",gc:["#bfb07c","#ddd0a0","#b0a270"],sh:8,shc:["#ffe8d8","#f6c2a8"],cau:"#9ff6ff",pulse:1},
    pc:{rock:["#6a7a70","#59685e"],coral:["#ff7a8a","#ff9a5a","#ff6aa8"]},props:[["coral",3],["seaweed",2],["boulder",1]]},
  resort:{n:"열대 휴양지",sig:["beachset"],fly:["para"],sky:["#28a4ff","#9ce2ff","#fff0d0"],hz:"#c4ece0",sun:[.25,.55,"#fff6c8"],
    hemi:["#dff6ff","#f0d9a8",.34],fx:{kind:"petal",n:55,col:["#ff6f91","#ffd166","#ffffff"],fall:1,sp:.32,sz:.9,wind:.2},
    gr:{t:"sand",seed:61,base:"#f3e3b8",gc:["#eadaa8","#fbefcc","#e0cf9a"],sh:14,shc:["#ffffff","#ffd6c0","#ffe8a0"]},
    pc:{bush:["#2f9a4a","#3fb05a"],fl:["#ff4f7a","#ffd166","#ff8a3a"]},props:[["palm",3],["hut",1],["flowerbush",1]]},
  steam:{n:"태엽 공방",sig:["sclock"],fly:["airship"],sky:["#1c120a","#463016","#684420"],hz:"#382614",
    hemi:["#ffc98a","#4a3018",.34],fx:{kind:"snow",n:36,col:["#d9d2c8","#bfb6aa"],fall:-1,sp:.28,sz:3.2},
    gr:{t:"plates",seed:67,base:"#6a4a26",pl:"#7d5a30",rv:"#d9a85a",rough:.6,metal:.35},
    pc:{metal:"#3a2a1c",light:"#ffbf6a"},props:[["gear",2],["pipe",2],["lamp",1]]},
  starobs:{n:"별빛 천문대",fly:["star"],sky:["#040920","#112050","#283a6e"],hz:"#1c2440",stars:1.3,neb:[.35,"#6a7aff","#c08aff"],
    hemi:["#9fb4ff","#2a2a40",.27],fx:{kind:"mote",n:80,col:["#ffffff","#ffe7a0","#bcd4ff"],fall:.08,sp:.1,sz:.6},
    gr:{t:"tiles",seed:71,base:"#3a3f55",ln:"#252a3c",var:"70,80,120"},
    pc:{metal:"#2a2e3a",light:"#ffe2a0"},props:[["telescope",2],["dome",1],["lamp",1]]},
  nova:{n:"초신성",sig:["planet"],fly:["star"],sky:["#04020c","#180830","#2e1048"],hz:"#160a26",stars:1,neb:[.9,"#ff5ad0","#ffb04a"],sun:[.6,.3,"#ffd0a0"],
    hemi:["#ff9ad8","#3a1a60",.30],fx:{kind:"mote",n:120,col:["#ff8ad8","#ffc87a","#9ad8ff"],fall:-.35,sp:.18},
    gr:{t:"space",seed:73,base:"#120a1e",nb:["255,90,208","255,176,74"],st:["#ff9ad8","#ffd08a","#ffffff"],pulse:1},
    pc:{rock:["#3a3046","#2a2236"],stone:"#2a2238",orb:"#ff8ad8",cry:"#ffb04a",cry2:"#ff5ad0"},props:[["orb",2],["crystal",2],["boulder",1]]},
  noir:{n:"카드 느와르",sig:["roulette"],fly:["cards"],sky:["#0a0508","#360a12","#560e18"],hz:"#1a0a0c",
    hemi:["#ffb0a0","#2a0a10",.28],fx:{kind:"petal",n:55,col:["#d81e2c","#f2ead8","#1a1a1a"],fall:1,sp:.28,sz:.9},
    gr:{t:"checker",seed:79,a:"#141012",b:"#4a0c16",ln:"#b8902e"},
    pc:{metal:"#1a1416",light:"#ff6a5a",pip:"#c8102e"},props:[["card",2],["spade",1],["lamp",1]]},

  galleon:{n:"대항해 범선",sig:["ship"],fly:["gulls"],sky:["#3a8ee8","#a8d8ff","#eaf6ff"],hz:"#6aa2c4",sun:[.3,.5,"#fff6d0"],
    hemi:["#dff0ff","#8a6a4a",.32],fx:{kind:"snow",n:45,col:["#ffffff","#e6f6ff"],fall:.3,sp:.35,sz:.55,wind:.8},
    gr:{t:"planks",seed:83,cols:["#a5784a","#b0834f","#9a6e42","#b8895a"],w:48,gap:"#5a3e24"},props:[["barrel",2],["crate",2],["anchor",1]]},
  pirate:{n:"검은 해적선",sig:["pship","tentacle"],fly:["parrot"],sky:["#03050c","#101828","#203048"],hz:"#141c2a",moon:[.6,.4,"#fff2d0"],stars:.8,
    hemi:["#8aa0d0","#2a2018",.27],fx:{kind:"mote",n:55,col:["#ffd45a","#ffb050"],fall:-.3,sp:.1},
    gr:{t:"planks",seed:89,cols:["#3a2a1e","#44301f","#33251a","#4a3424"],w:48,gap:"#150e08"},
    pc:{metal:"#2a2420",light:"#ffbf5a"},props:[["chest",1],["barrel",2],["lamp",1]]},
  blackhole:{n:"블랙홀",sig:["bhole"],sky:["#000000","#05040a","#0a0812"],hz:"#08060e",stars:1.4,neb:[.5,"#ff8a3a","#5a3aff"],sun:[.55,.22,"#ffb060"],
    hemi:["#ffb27a","#1a1030",.26],fx:{kind:"mote",n:110,col:["#ffb060","#ff7a3a","#c8a8ff"],fall:0,sp:.14,wind:.45},
    gr:{t:"space",seed:97,base:"#08060c",nb:["255,138,58","90,58,255"],st:["#ffffff","#ffc890"]},
    pc:{rock:["#3a3640","#2a2730","#4a4450"],stone:"#1a1820",orb:"#ffb060"},props:[["boulder",3],["orb",1]]},
  bigbang:{n:"빅뱅",sig:["galaxy"],fly:["star"],sky:["#14052a","#4a1670","#c86a6a"],hz:"#2a1040",stars:1,neb:[1.1,"#ffd25a","#5ae0ff"],sun:[.5,.35,"#fff2c0"],
    hemi:["#ffd8a8","#3a1a6a",.32],fx:{kind:"mote",n:150,col:["#ffd25a","#5ae0ff","#ff7ad8","#ffffff"],fall:-.2,sp:.2},
    gr:{t:"space",seed:101,base:"#1a0a2e",nb:["255,210,90","90,224,255"],st:["#ffffff","#ffe08a","#9af0ff"],pulse:1},
    pc:{stone:"#2a1a40",orb:"#fff2c0",cry:"#5ae0ff",cry2:"#ffd25a",rock:["#3a2a50","#2a1e3a"]},props:[["orb",2],["crystal",2],["crystal2",1]]},
  volcano:{n:"용의 화산",sig:["volcano"],fly:["dragon"],sky:["#0e0404","#460c06","#8a2a0a"],hz:"#360e06",
    hemi:["#ff8a4a","#2a0a06",.34],fx:{kind:"mote",n:120,col:["#ffb040","#ff6a20","#ffd080"],fall:-1,sp:.42,sz:.7},
    gr:{t:"veins",seed:103,base:"#1e1414",sp:"90,50,40",blob:"60,20,10",vc:["#ff6a1a","#ffb040"],vd:"#0e0808",pulse:1},
    pc:{spire:["#2a1a18","#3a2420","#1e1210"],rock:["#2e2220","#3a2a26"],cry:"#ff7a2a",cry2:"#ffc04a"},props:[["spire",2],["crystal",2],["boulder",1]]},

  g3pub:{n:"선술집의 밤",sig:["dartboard"],sky:["#120a05","#2c1a0c","#482c16"],hz:"#28180c",
    hemi:["#ffc27a","#3a2412",.36],fx:{kind:"mote",n:45,col:["#ffd08a"],fall:.05,sp:.08,sz:.45},
    gr:{t:"planks",seed:107,cols:["#6a4528","#734b2c","#5e3d24","#7a5232"],w:40,gap:"#2a1a0e"},
    pc:{metal:"#2a2018",light:"#ffbf6a",seat:"#7a2a22"},props:[["barrel",2],["stool",2],["lamp",1]]},
  g3alley:{n:"달밤 볼링장",sig:["bball"],sky:["#060a1e","#182450","#363a6a"],hz:"#1e2240",moon:[.4,.45,"#fff4d8"],stars:1,
    hemi:["#b8c4ff","#5a4030",.30],fx:{kind:"mote",n:55,col:["#fff2a0","#c8ffb0"],fall:.08,sp:.1,sz:.8},
    gr:{t:"planks",seed:109,cols:["#c89a5e","#d0a466","#bf9154","#d8ac70"],w:24,gap:"#9a7040",rough:.45},
    pc:{metal:"#2a2c36",light:"#fff0c0"},props:[["pins",2],["lamp",2]]},
  g3hill:{n:"바람 언덕",sig:["flag"],fly:["kite"],sky:["#56b2ff","#c6e8ff","#eef8e6"],hz:"#d0e8c0",sun:[.2,.5,"#fff8d8"],
    hemi:["#eaf6ff","#8ac870",.32],fx:{kind:"petal",n:90,col:["#9ad86a","#ffffff","#c8f0a0"],fall:.35,sp:.55,sz:.7,wind:1.1},
    gr:{t:"grass",seed:113,base:"#7cc062",bl:["#70b456","#8ccc6e","#9ed67e","#64a84c"],fl:20,flc:["#ffffff","#fff2a6"],pet:0},
    pc:{leaf:["#5aae48","#6ec058","#4e9e3e","#80cc66","#62b44e"],bush:["#5aa848","#6cb858"],fl:["#ffffff","#fff1a0","#ffc2d8"]},
    props:[["windmill",1],["tree",2],["flowerbush",1]]},
  g3pool:{n:"늦은 당구장",sig:["ptable"],sky:["#050e0a","#0e2216","#183222"],hz:"#0c1a12",
    hemi:["#ffe2a8","#1a2a1e",.32],fx:{kind:"mote",n:45,col:["#ffe8b0"],fall:.05,sp:.08,sz:.45},
    gr:{t:"carpet",seed:127,base:"#1c3628",pc:"#2c5a40",dot:"#3a6a4c"},
    pc:{metal:"#1e2420",light:"#ffe2a0",seat:"#2a2a2a"},props:[["cuerack",1],["stool",2],["lamp",1]]},
  g3room:{n:"거실의 오후",sig:["ludo"],sky:["#eed6b4","#f8e6cc","#fff2e0"],hz:"#e6cfac",sun:[.8,.25,"#fff0c8"],
    hemi:["#fff0d8","#b08a60",.38],fx:{kind:"snow",n:45,col:["#fff6dc"],fall:.05,sp:.08,sz:.35},
    gr:{t:"planks",seed:131,cols:["#b88a58","#c29460","#ae8050","#ca9c68"],w:40,gap:"#7a5632"},
    pc:{fab:"#6a8aa8",light:"#ffe2a8"},props:[["plant",2],["floorlamp",1],["sofa",1]]},
  g3rink:{n:"네온 오락실",sig:["ahockey"],sky:["#05020e","#140a2a","#200e3a"],hz:"#120826",
    hemi:["#ff6ad8","#2ae0ff",.30],fx:{kind:"mote",n:80,col:["#ff4fd8","#3ff0ff","#ffe14f"],fall:-.2,sp:.14},
    gr:{t:"grid",seed:137,base:"#0c0818",gc:["#3ff0ff","#ff4fd8"],pulse:1},
    pc:{scr:"#3ff0ff",neon:"#ff4fd8"},props:[["arcade",2],["neonpole",2]]},
  g3gym:{n:"오후의 체육관",sig:["pingtable"],sky:["#d6c6a6","#ede0c6","#f6ecd8"],hz:"#dec698",sun:[.75,.3,"#fff4d8"],
    hemi:["#fff4e0","#c89a5a",.38],fx:{kind:"snow",n:40,col:["#fff8e4"],fall:.05,sp:.08,sz:.35},
    gr:{t:"planks",seed:139,cols:["#d8a868","#dfb070","#cf9e5e","#e4b878"],w:24,gap:"#b0824a",rough:.5},
    props:[["ballrack",1],["cone",2],["bench",1]]},

  /* 색 테마 다섯: 그 색의 하늘과 바닥, 같은 색으로 쌓은 돌탑과 은은한 빛 구슬 */
  lavender:{n:"라벤더",sky:["#4a3488","#b598e6","#efeaf6"],hz:"#cfc2e6",sun:[.4,.3,"#fff4ff"],
    hemi:["#efe6ff","#7b55c7",.32],fx:{kind:"mote",n:60,col:["#dcc8ff","#ffffff","#b292ff"],fall:-.15,sp:.12},
    gr:{t:"plain",seed:151,base:"#9a86c8",b2:["123,85,199","230,220,245"]},
    pc:{c:["#7b55c7","#b598e6","#8a63c9","#dcc8ff"],stone:"#6440ad",orb:"#dcc8ff",bush:["#8a63c9","#9a78d8"],fl:["#ffffff","#dcc8ff","#b292ff"]},props:[["cairn",2],["orb",1],["bush",1]]},
  mint:{n:"민트",sky:["#1a7a64","#8fe0c8","#e8f4ef"],hz:"#c4e6d8",sun:[.4,.3,"#f4fff8"],
    hemi:["#e8fff6","#1f9e7a",.32],fx:{kind:"mote",n:60,col:["#9cebd6","#ffffff","#47d6ab"],fall:-.15,sp:.12},
    gr:{t:"plain",seed:157,base:"#6cbfa4",b2:["31,158,122","220,239,230"]},
    pc:{c:["#1f9e7a","#6fcfb6","#2b9c84","#9cebd6"],stone:"#178263",orb:"#9cebd6",bush:["#2b9c84","#3aae92"],fl:["#ffffff","#9cebd6","#e8f4ef"]},props:[["cairn",2],["orb",1],["bush",1]]},
  coral:{n:"코랄",sky:["#a8402e","#f0a587","#f8ece7"],hz:"#ecd0c4",sun:[.4,.3,"#fff4ec"],
    hemi:["#fff0ea","#e2573f",.32],fx:{kind:"mote",n:60,col:["#ffc1aa","#ffffff","#ff9a79"],fall:-.15,sp:.12},
    gr:{t:"plain",seed:163,base:"#d98a70",b2:["226,87,63","243,224,216"]},
    pc:{c:["#e2573f","#f0a587","#d9744f","#ffc1aa"],stone:"#c4442e",orb:"#ffc1aa",bush:["#d9744f","#e8846a"],fl:["#ffffff","#ffc1aa","#fff1a0"]},props:[["cairn",2],["orb",1],["bush",1]]},
  midnight:{n:"미드나잇",sky:["#050a1a","#132049","#2c47bd"],hz:"#1a2650",stars:.8,
    hemi:["#8ba3ff","#132049",.30],fx:{kind:"mote",n:70,col:["#b9c8ff","#ffffff","#6f8cff"],fall:-.12,sp:.1},
    gr:{t:"plain",seed:167,base:"#24346e",b2:["61,91,217","14,20,36"]},
    pc:{c:["#3d5bd9","#8ea6f0","#2c47bd","#b9c8ff"],stone:"#1f3270",orb:"#b9c8ff",bush:["#2c47bd","#3d5bd9"],fl:["#ffffff","#b9c8ff","#8ba3ff"]},props:[["cairn",2],["orb",1],["bush",1]]},
  mocha:{n:"모카",sky:["#3a2418","#a8783f","#f1ebe4"],hz:"#dccfbe",sun:[.4,.3,"#fff6ea"],
    hemi:["#fff2e4","#9a5b34",.34],fx:{kind:"mote",n:55,col:["#ecc89a","#ffffff","#d9a86a"],fall:-.12,sp:.1},
    gr:{t:"plain",seed:173,base:"#a8835e",b2:["154,91,52","232,223,212"]},
    pc:{c:["#9a5b34","#d1aa76","#7e4826","#ecc89a"],stone:"#4f3424",orb:"#ecc89a",bush:["#7e5a38","#8e6a44"],fl:["#ffffff","#ecc89a","#d38b5c"]},props:[["cairn",2],["orb",1],["bush",1]]}
};
var S={inR:0,key:"",T:null,on:false,main:null,seq:[],fid:0,recFid:-1,seqRen:null,lastGame:0,lastRep:0,rep:false,t0:performance.now(),
  cache:{},lay:{at:0,sig:""},stat:{reps:0,upd:0,updMs:0}};

/* ───────── 작은 도구 ───────── */
function rng(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function cvs(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function col(T,s){return new T.Color(s);}
function noRay(o){o.traverse(function(m){m.raycast=function(){};});return o;}

/* 여러 도형을 정점 색을 가진 한 도형으로 합치기(소품 하나 = 그리기 1~2번) */
function merge(T,parts){
  var pos=[],nor=[],cl=[];
  parts.forEach(function(p){
    var g=p.g.index?p.g.toNonIndexed():p.g.clone();g.applyMatrix4(p.m);
    var a=g.attributes.position,n=g.attributes.normal,c=new T.Color(p.c),i;
    for(i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));cl.push(c.r,c.g,c.b);}
  });
  var o=new T.BufferGeometry();o.setAttribute("position",new T.Float32BufferAttribute(pos,3));o.setAttribute("normal",new T.Float32BufferAttribute(nor,3));o.setAttribute("color",new T.Float32BufferAttribute(cl,3));
  o.computeBoundingBox();o.computeBoundingSphere();return o;
}
function M(T,x,y,z,sx,sy,sz,ry,rx,rz){var m=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0));m.compose(new T.Vector3(x,y,z),q,new T.Vector3(sx,sy==null?sx:sy,sz==null?sx:sz));return m;}

/* ───────── 바닥 무늬(이어 붙여도 이음매 없는 512 타일) ───────── */
function wrapDraw(S2,x,y,r,f){for(var i=-1;i<=1;i++)for(var j=-1;j<=1;j++){var xx=x+i*S2,yy=y+j*S2;if(xx>-r&&xx<S2+r&&yy>-r&&yy<S2+r)f(xx,yy);}}
function groundTex(T,k){
  var G=THEMES[k].gr,S2=512,c=cvs(S2,S2),x=c.getContext("2d"),e=null,y=null,r=rng(G.seed||17),i,j;
  function em(){e=cvs(S2,S2);y=e.getContext("2d");y.fillStyle="#000";y.fillRect(0,0,S2,S2);return y;}
  function blob(cx,rgb,a,n,r0,r1){for(var q=0;q<n;q++){var bx=r()*S2,by=r()*S2,br=r0+r()*(r1-r0);wrapDraw(S2,bx,by,br,function(a2,b2){var gg=cx.createRadialGradient(a2,b2,1,a2,b2,br);gg.addColorStop(0,"rgba("+rgb+","+a+")");gg.addColorStop(1,"rgba("+rgb+",0)");cx.fillStyle=gg;cx.fillRect(a2-br,b2-br,br*2,br*2);});}}
  function leaf(n,cl,s0,s1,al){for(var q=0;q<n;q++){var px=r()*S2,py=r()*S2,pr=r()*6.3,ps=s0+r()*(s1-s0),pc=cl[q%cl.length];wrapDraw(S2,px,py,s1*2,function(a,b){x.save();x.translate(a,b);x.rotate(pr);x.globalAlpha=al;x.fillStyle=pc;x.beginPath();x.ellipse(0,0,ps,ps*.62,0,0,7);x.fill();x.restore();});}x.globalAlpha=1;}
  var t=G.t;
  if(t==="grass"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    for(i=0;i<5200;i++){x.fillStyle=G.bl[i%4];x.globalAlpha=.55;x.fillRect(r()*S2,r()*S2,1.5+r()*2,3+r()*5);}
    x.globalAlpha=1;
    for(i=0;i<(G.fl||0);i++){var fx=r()*S2,fy=r()*S2,fc=G.flc[i%G.flc.length];wrapDraw(S2,fx,fy,6,function(a,b){x.fillStyle=fc;for(var p=0;p<5;p++){x.beginPath();x.arc(a+Math.cos(p*1.26)*2.6,b+Math.sin(p*1.26)*2.6,2.1,0,7);x.fill();}x.fillStyle="#f4c542";x.beginPath();x.arc(a,b,1.4,0,7);x.fill();});}
    for(i=0;i<(G.pet||0);i++){var px=r()*S2,py=r()*S2,pr=r()*6.3,ps=3+r()*3;wrapDraw(S2,px,py,8,function(a,b){x.save();x.translate(a,b);x.rotate(pr);x.fillStyle=r()<.5?G.petc[0]:G.petc[1];x.beginPath();x.ellipse(0,0,ps,ps*.62,0,0,7);x.fill();x.restore();});}
    if(G.lv)leaf(G.lv,G.lvc,4,8,.92);
  }else if(t==="snow"){
    var g=x.createLinearGradient(0,0,S2,S2);g.addColorStop(0,"#e9f0ff");g.addColorStop(.5,"#dfe8fb");g.addColorStop(1,"#e9f0ff");x.fillStyle=g;x.fillRect(0,0,S2,S2);
    for(i=0;i<26;i++){var dx=r()*S2,dy=r()*S2,dr=30+r()*70;wrapDraw(S2,dx,dy,dr,function(a,b){var gg=x.createRadialGradient(a,b,1,a,b,dr);gg.addColorStop(0,"rgba(150,175,230,.22)");gg.addColorStop(1,"rgba(150,175,230,0)");x.fillStyle=gg;x.fillRect(a-dr,b-dr,dr*2,dr*2);});}
    for(i=0;i<900;i++){x.fillStyle="rgba(255,255,255,"+(.4+r()*.6)+")";x.fillRect(r()*S2,r()*S2,1,1);}
    for(i=0;i<60;i++){x.fillStyle="rgba(170,200,255,.55)";x.fillRect(r()*S2,r()*S2,1.5,1.5);}
  }else if(t==="veins"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    for(i=0;i<4000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":G.sp)+","+(.05+r()*.08)+")";var sz=1+r()*3;x.fillRect(r()*S2,r()*S2,sz,sz);}
    blob(x,G.blob,.5,40,20,70);
    /* 빛나는 줄기: 같은 선을 무늬와 빛 지도에 함께 그림 */
    em();
    var veins=[];for(i=0;i<9;i++){var vx=r()*S2,vy=r()*S2,pts=[[vx,vy]],a2=r()*6.3;for(var s=0;s<7;s++){a2+=r()-.5;vx+=Math.cos(a2)*(18+r()*20);vy+=Math.sin(a2)*(18+r()*20);pts.push([vx,vy]);}veins.push({p:pts,c:i%3?G.vc[0]:G.vc[1]});}
    [x,y].forEach(function(cx,ci){veins.forEach(function(v){for(var w=0;w<2;w++){cx.strokeStyle=ci?v.c:G.vd;cx.globalAlpha=ci?(w?1:.35):.9;cx.lineWidth=w?1.4:(ci?6:3);
      for(var oi=-1;oi<=1;oi++)for(var oj=-1;oj<=1;oj++){cx.beginPath();v.p.forEach(function(p,j2){var X=p[0]+oi*S2,Y=p[1]+oj*S2;if(j2)cx.lineTo(X,Y);else cx.moveTo(X,Y);});cx.stroke();}}});cx.globalAlpha=1;});
  }else if(t==="sand"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    blob(x,"255,255,255",.10,14,40,90);
    if(G.wet){for(i=0;i<10;i++){var wy=r()*S2,wa=.05+r()*.06;for(var o=-1;o<=1;o++){x.strokeStyle="rgba(60,50,40,"+wa+")";x.lineWidth=10+r()*14;x.beginPath();for(j=0;j<=16;j++){var X=j*32,Y=wy+o*S2+Math.sin(j*.7+i)*8;if(j)x.lineTo(X,Y);else x.moveTo(X,Y);}x.stroke();}}
      for(i=0;i<6;i++){var fy2=r()*S2;for(var o2=-1;o2<=1;o2++){x.strokeStyle="rgba(255,255,255,.35)";x.lineWidth=1.5;x.beginPath();for(j=0;j<=32;j++){var X2=j*16,Y2=fy2+o2*S2+Math.sin(j*.9+i*2)*4;if(j)x.lineTo(X2,Y2);else x.moveTo(X2,Y2);}x.stroke();}}}
    for(i=0;i<6500;i++){x.fillStyle=G.gc[i%G.gc.length];x.globalAlpha=.55;var gs=.8+r()*1.6;x.fillRect(r()*S2,r()*S2,gs,gs);}
    x.globalAlpha=1;
    for(i=0;i<(G.sh||0);i++){var sx=r()*S2,sy=r()*S2,sr2=r()*6.3,sc=G.shc[i%G.shc.length];wrapDraw(S2,sx,sy,10,function(a,b){x.save();x.translate(a,b);x.rotate(sr2);x.fillStyle=sc;x.beginPath();x.moveTo(0,4);x.arc(0,4,7,-2.4,-.74);x.closePath();x.fill();x.strokeStyle="rgba(120,90,70,.35)";x.lineWidth=.8;for(var q=-2;q<=2;q++){x.beginPath();x.moveTo(0,4);x.lineTo(Math.sin(q*.36)*6.5,4-Math.cos(q*.36)*6.5);x.stroke();}x.restore();});}
    if(G.cau){em();y.strokeStyle=G.cau;y.lineWidth=2.2;
      for(i=0;i<14;i++){var cy0=i*S2/14;y.globalAlpha=.35+r()*.25;for(var o3=-1;o3<=1;o3++){y.beginPath();for(j=0;j<=32;j++){var X3=j*16,Y3=cy0+o3*S2+Math.sin(j*.78+i*1.7)*9+Math.sin(j*.31+i)*6;if(j)y.lineTo(X3,Y3);else y.moveTo(X3,Y3);}y.stroke();}}
      y.globalAlpha=1;}
  }else if(t==="planks"){
    var w=G.w||48,n2=Math.round(S2/w);w=S2/n2;
    for(i=0;i<n2;i++){var y0=i*w,p0=-r()*200;
      for(var xx=p0;xx<S2+p0-1;){var L=150+r()*160;if(xx+L>S2+p0)L=S2+p0-xx;   /* 줄 끝이 첫 판자 시작과 딱 맞게: 가로로 이음매 없음 */
        var cc=G.cols[Math.floor(r()*G.cols.length)],gl=[];for(j=0;j<5;j++)gl.push([.05+r()*.07,y0+2+r()*(w-4),r()*3-1.5,r()*3-1.5]);
        for(var o4=-1;o4<=1;o4++){var X4=xx+o4*S2;if(X4>S2||X4+L<0)continue;x.fillStyle=cc;x.fillRect(X4,y0,L,w);
          gl.forEach(function(q){x.strokeStyle="rgba(0,0,0,"+q[0]+")";x.lineWidth=1;x.beginPath();x.moveTo(X4,q[1]);x.bezierCurveTo(X4+L*.3,q[1]+q[2],X4+L*.6,q[1]+q[3],X4+L,q[1]);x.stroke();});
          x.fillStyle=G.gap;x.fillRect(X4-1,y0,2,w);x.globalAlpha=.6;x.fillRect(X4+5,y0+w*.25,1.5,1.5);x.fillRect(X4+5,y0+w*.7,1.5,1.5);x.globalAlpha=1;}
        xx+=L;}
      x.fillStyle=G.gap;x.fillRect(0,y0,S2,1.5);}
  }else if(t==="carpet"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    for(i=0;i<5000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,255,255")+","+(.03+r()*.04)+")";x.fillRect(r()*S2,r()*S2,1.5,1.5);}
    x.strokeStyle=G.pc;x.lineWidth=2;x.globalAlpha=.75;
    for(i=-8;i<=8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64+S2,S2);x.stroke();x.beginPath();x.moveTo(i*64+S2,0);x.lineTo(i*64,S2);x.stroke();}
    x.globalAlpha=1;x.fillStyle=G.dot;
    for(i=0;i<8;i++)for(j=0;j<8;j++){var cx2=i*64+32,cy2=j*64;[[cx2,cy2],[i*64,j*64+32]].forEach(function(p){x.save();x.translate(p[0],p[1]);x.rotate(Math.PI/4);x.fillRect(-4,-4,8,8);x.restore();});}
  }else if(t==="checker"){
    for(i=0;i<8;i++)for(j=0;j<8;j++){x.fillStyle=(i+j)%2?G.a:G.b;x.fillRect(i*64,j*64,64,64);}
    for(i=0;i<5000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,255,255")+","+(.02+r()*.04)+")";x.fillRect(r()*S2,r()*S2,1.5,1.5);}
    x.strokeStyle=G.ln;x.globalAlpha=.55;x.lineWidth=1.5;for(i=0;i<=8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,S2);x.stroke();x.beginPath();x.moveTo(0,i*64);x.lineTo(S2,i*64);x.stroke();}x.globalAlpha=1;
  }else if(t==="tiles"){
    x.fillStyle=G.ln;x.fillRect(0,0,S2,S2);
    for(i=0;i<4;i++)for(j=0;j<4;j++){var v=r()*.18;x.fillStyle=G.base;x.fillRect(i*128+3,j*128+3,122,122);x.fillStyle="rgba("+G.var+","+v+")";x.fillRect(i*128+3,j*128+3,122,122);}
    for(i=0;i<5000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,255,255")+","+(.03+r()*.05)+")";x.fillRect(r()*S2,r()*S2,1.5,1.5);}
    x.strokeStyle="rgba(0,0,0,.25)";x.lineWidth=1;for(i=0;i<8;i++){var kx=r()*S2,ky=r()*S2;x.beginPath();x.moveTo(kx,ky);for(j=0;j<4;j++){kx+=r()*16-8;ky+=r()*16-8;x.lineTo(kx,ky);}x.stroke();}
  }else if(t==="grid"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    for(i=0;i<3000;i++){x.fillStyle="rgba(255,255,255,"+(.02+r()*.03)+")";x.fillRect(r()*S2,r()*S2,1.5,1.5);}
    em();
    [x,y].forEach(function(cx,ci){for(var q=0;q<8;q++){var cl=G.gc[q%2];cx.strokeStyle=cl;
      for(var w2=0;w2<2;w2++){cx.globalAlpha=ci?(w2?1:.3):(w2?.35:.12);cx.lineWidth=w2?1.6:7;cx.beginPath();cx.moveTo(q*64,0);cx.lineTo(q*64,S2);cx.stroke();cx.beginPath();cx.moveTo(0,q*64+32);cx.lineTo(S2,q*64+32);cx.stroke();}}cx.globalAlpha=1;});
  }else if(t==="space"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    blob(x,G.nb[0],.16,10,40,110);blob(x,G.nb[1],.12,10,40,110);
    for(i=0;i<3000;i++){x.fillStyle="rgba(0,0,0,"+(.05+r()*.08)+")";var z2=1+r()*2.5;x.fillRect(r()*S2,r()*S2,z2,z2);}
    em();
    for(i=0;i<260;i++){var stc=G.st[i%G.st.length],stx=r()*S2,sty=r()*S2,sr3=.6+r()*1.4;[x,y].forEach(function(cx,ci){cx.globalAlpha=ci?.9:.5;cx.fillStyle=stc;cx.beginPath();cx.arc(stx,sty,sr3,0,7);cx.fill();});}
    x.globalAlpha=1;y.globalAlpha=1;
  }else if(t==="plain"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    blob(x,G.b2[0],.22,18,40,110);blob(x,G.b2[1],.18,18,40,110);
    for(i=0;i<5000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,255,255")+","+(.02+r()*.04)+")";x.fillRect(r()*S2,r()*S2,1.5,1.5);}
  }else if(t==="soil"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    for(i=0;i<6000;i++){x.fillStyle=G.spc[i%G.spc.length];x.globalAlpha=.5;var z3=1+r()*2.5;x.fillRect(r()*S2,r()*S2,z3,z3);}
    x.globalAlpha=1;blob(x,"0,0,0",.25,20,30,80);
    for(i=0;i<140;i++){var tx2=r()*S2,ty2=r()*S2;x.strokeStyle=G.tf;x.globalAlpha=.7;x.lineWidth=1.2;for(j=0;j<4;j++){x.beginPath();x.moveTo(tx2+j*1.5,ty2);x.lineTo(tx2+j*1.5+r()*4-2,ty2-4-r()*5);x.stroke();}}
    x.globalAlpha=1;if(G.lv)leaf(G.lv,G.lvc,4,7,.8);
  }else if(t==="plates"){
    x.fillStyle=G.base;x.fillRect(0,0,S2,S2);
    for(i=0;i<4;i++)for(j=0;j<4;j++){var X0=i*128,Y0=j*128;x.fillStyle=G.pl;x.globalAlpha=.6+r()*.4;x.fillRect(X0+3,Y0+3,122,122);x.globalAlpha=1;
      x.fillStyle="rgba(255,230,180,.12)";x.fillRect(X0+3,Y0+3,122,3);x.fillRect(X0+3,Y0+3,3,122);x.fillStyle="rgba(0,0,0,.3)";x.fillRect(X0+3,Y0+122,122,3);x.fillRect(X0+122,Y0+3,3,122);
      [[12,12],[116,12],[12,116],[116,116]].forEach(function(p){var gg=x.createRadialGradient(X0+p[0]-1,Y0+p[1]-1,0,X0+p[0],Y0+p[1],4);gg.addColorStop(0,G.rv);gg.addColorStop(1,"rgba(0,0,0,.4)");x.fillStyle=gg;x.beginPath();x.arc(X0+p[0],Y0+p[1],4,0,7);x.fill();});}
    for(i=0;i<5000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,220,160")+","+(.03+r()*.05)+")";x.fillRect(r()*S2,r()*S2,1.5,1.5);}
  }
  function tx(cv){var tt=new T.CanvasTexture(cv);tt.colorSpace=T.SRGBColorSpace;tt.wrapS=tt.wrapT=T.RepeatWrapping;tt.anisotropy=4;return tt;}
  return {map:tx(c),em:e?tx(e):null};
}

/* ───────── 하늘 공(카메라를 따라다니며 맨 먼저 그림) ───────── */
function makeSky(T,th){
  var nb=th.neb||[0,"#000000","#000000"];
  var u={uTop:{value:col(T,th.sky[0])},uMid:{value:col(T,th.sky[1])},uBot:{value:col(T,th.sky[2])},uHz:{value:col(T,th.hz)},
    uStar:{value:th.stars||0},uT:{value:0},uSun:{value:new T.Vector3(0,-1,0)},uSunC:{value:col(T,"#ffffff")},uSunK:{value:0},
    uNeb:{value:nb[0]},uNA:{value:col(T,nb[1])},uNB:{value:col(T,nb[2])}};
  var lt=th.sun||th.moon;if(lt){var az=lt[0]*6.283,el=lt[1];u.uSun.value.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).normalize();u.uSunC.value=col(T,lt[2]);u.uSunK.value=th.moon?1:.6;}
  var m=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthTest:false,depthWrite:false,fog:false,
    vertexShader:"varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform vec3 uTop,uMid,uBot,uHz,uSunC,uSun,uNA,uNB;uniform float uStar,uT,uSunK,uNeb;varying vec3 vD;"+
      "float h(vec3 p){p=fract(p*vec3(443.897,441.423,437.195));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}"+
      "void main(){float y=vD.y;vec3 c=y>0.?mix(uMid,uTop,smoothstep(0.,.75,y)):mix(uMid,uBot,smoothstep(0.,-.12,y));c=mix(c,uHz,smoothstep(-.05,-.45,y));"+
      "if(uNeb>0.){vec3 d=vD;float n=sin(d.x*3.1+sin(d.y*2.7+d.z*1.9+uT*.02)*1.6)*sin(d.z*2.6+sin(d.x*3.3-d.y*1.7)*1.4)*.5+.5;float n2=sin(d.y*4.3+d.x*2.1-d.z*3.7)*.5+.5;"+
        "c+=mix(uNA,uNB,n2)*pow(n,2.6)*uNeb*.55*smoothstep(-.15,.35,y);}"+
      "if(uStar>0.&&y>.02){vec3 q=floor(vD*180.);float s=h(q);float tw=.65+.35*sin(uT*.8+s*40.);c+=vec3(.9,.92,1.)*step(.9965,s)*tw*uStar*smoothstep(.02,.3,y);}"+
      "float d=max(dot(normalize(vD),uSun),0.);if(uSunK>0.){c+=uSunC*(pow(d,800.)*1.4*uSunK+pow(d,40.)*.25+pow(d,6.)*.12);}"+
      "gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});
  var o=new T.Mesh(new T.SphereGeometry(1,32,16),m);o.renderOrder=-1e4;o.frustumCulled=false;o.name="g3thSky";return o;
}

/* ───────── 바닥(게임 바닥 위에 한 겹, 멀어질수록 지평선 색으로 녹음) ───────── */
function makeGround(T,th,k,geo){
  var tx=groundTex(T,k),G=th.gr;
  var m=new T.MeshStandardMaterial({map:tx.map,roughness:G.rough!=null?G.rough:.95,metalness:G.metal||0,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});
  if(tx.em){m.emissiveMap=tx.em;m.emissive=col(T,"#ffffff");m.emissiveIntensity=G.t==="sand"?.45:G.t==="grid"?.6:.9;}
  if(G.t==="snow"){m.emissive=col(T,"#1a2550");m.emissiveIntensity=.35;}
  var U={uC:{value:new T.Vector2()},uR0:{value:10},uR1:{value:40},uHz:{value:col(T,th.hz)},uRep:{value:1},uGl:{value:1}};
  m.onBeforeCompile=function(sh){
    Object.keys(U).forEach(function(n){sh.uniforms[n]=U[n];});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vWp;").replace("#include <fog_vertex>","#include <fog_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vWp;uniform vec2 uC;uniform float uR0,uR1,uGl;uniform vec3 uHz;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance*=uGl;")
      .replace("#include <tonemapping_fragment>","gl_FragColor.rgb=mix(gl_FragColor.rgb,uHz,smoothstep(uR0,uR1,distance(vWp.xz,uC)));\n#include <tonemapping_fragment>");
  };
  m.customProgramCacheKey=function(){return "g3thG";};
  var g=new T.Mesh(geo,m);g.matrixAutoUpdate=false;g.receiveShadow=true;g.name="g3thGround";g.userData.U=U;
  return g;
}

/* ───────── 소품(키 1 기준으로 만들고 늘려 씀). 색은 테마의 pc 로 바꿔 씀 ───────── */
function propMaker(T,k){
  var C=S.cache[k]||(S.cache[k]={}),I=Math.PI,P=THEMES[k].pc||{};
  function pc(n,d){return P[n]!=null?P[n]:d;}
  function Cy(a,b,h,s){return new T.CylinderGeometry(a,b,h,s||8);}
  function Bx(w,h,d){return new T.BoxGeometry(w,h,d);}
  function Sp(r,d){return new T.IcosahedronGeometry(r,d==null?1:d);}
  function Co(r,h,s){return new T.ConeGeometry(r,h,s||8);}
  function To(R,t,s,a){return new T.TorusGeometry(R,t,6,s||12,a==null?I*2:a);}
  function std(){return C.std||(C.std=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8,metalness:0,fog:false}));}
  function glowMat(c){return C["g"+c]||(C["g"+c]=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.2,roughness:.3,metalness:0,transparent:true,opacity:.92,flatShading:true,fog:false}));}
  function halo(c){
    if(!C.ht){var cv=cvs(64,64),x=cv.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,.9)");g.addColorStop(.35,"rgba(255,255,255,.28)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);C.ht=new T.CanvasTexture(cv);}
    var s=new T.Sprite(new T.SpriteMaterial({map:C.ht,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.75}));s.userData.halo=1;return s;
  }
  function mk(n,f){return function(){return C[n]||(C[n]=merge(T,f()));};}
  function p(g,m,c){return {g:g,m:m,c:c};}
  var B={
    tree:mk("tree",function(){var L=pc("leaf",["#ffb8cf","#ffc9da","#ff9fbe","#ffd5e3","#ffadc7"]),tr=pc("trunk","#6b4630");return [
      p(Cy(.05,.08,.55,7),M(T,0,.27,0,1),tr),p(Cy(.025,.04,.32,6),M(T,.1,.5,0,1,1,1,0,0,-.7),tr),
      p(Sp(.3),M(T,0,.78,0,1,.8,1),L[0]),p(Sp(.22),M(T,.22,.66,.05,1,.85,1),L[1]),p(Sp(.2),M(T,-.2,.68,-.06,1,.85,1),L[2]),p(Sp(.18),M(T,.04,.95,.12,1,.8,1),L[3]),p(Sp(.16),M(T,-.06,.62,.22,1,.8,1),L[4])];}),
    bush:mk("bush",function(){var L=pc("bush",["#5fa64e","#6fb85a"]),F=pc("fl",["#ffffff","#ffc2d8","#fff1a0"]);return [p(Sp(.22),M(T,0,.14,0,1.2,.75,1),L[0]),p(Sp(.16),M(T,.17,.12,.05,1,.8,1),L[1]),
      p(Sp(.05,0),M(T,.05,.3,.12,1),F[0]),p(Sp(.05,0),M(T,-.12,.25,.08,1),F[1]),p(Sp(.045,0),M(T,.2,.22,-.06,1),F[2])];}),
    flowerbush:mk("flowerbush",function(){var L=pc("bush",["#5fa64e","#6fb85a"]),F=pc("fl",["#ffffff","#ffc2d8","#fff1a0"]),a=[p(Sp(.24),M(T,0,.16,0,1.3,.8,1.1),L[0]),p(Sp(.18),M(T,.24,.13,.04,1,.8,1),L[1]),p(Sp(.17),M(T,-.22,.12,-.04,1,.8,1),L[1])];
      [[.05,.34,.12],[-.12,.3,.1],[.22,.26,-.05],[-.25,.22,.1],[.12,.3,-.14],[-.05,.36,-.08],[.3,.2,.12]].forEach(function(q,i){a.push(p(Sp(.055,0),M(T,q[0],q[1],q[2],1,.7,1),F[i%F.length]));});return a;}),
    fence:mk("fence",function(){var w=pc("wood","#b48a5a"),a=[];[-.42,0,.42].forEach(function(x){a.push(p(Bx(.06,.46,.06),M(T,x,.23,0,1),w));a.push(p(Co(.045,.06,4),M(T,x,.49,0,1,1,1,I/4),w));});
      a.push(p(Bx(.92,.05,.03),M(T,0,.18,.035,1),w));a.push(p(Bx(.92,.05,.03),M(T,0,.35,.035,1),w));return a;}),
    pine:mk("pine",function(){return [p(Cy(.04,.06,.18,6),M(T,0,.09,0,1),"#4a3424"),
      p(Co(.3,.38),M(T,0,.32,0,1),"#1f4b3b"),p(Co(.31,.08),M(T,0,.47,0,1),"#eef4ff"),p(Co(.23,.32),M(T,0,.58,0,1),"#24573f"),p(Co(.24,.07),M(T,0,.71,0,1),"#f4f8ff"),
      p(Co(.15,.28),M(T,0,.82,0,1),"#2a6346"),p(Co(.1,.12),M(T,0,.93,0,1),"#ffffff")];}),
    snowman:mk("snowman",function(){return [p(Sp(.2,2),M(T,0,.18,0,1),"#f5f8ff"),p(Sp(.14,2),M(T,0,.45,0,1),"#f8faff"),p(Sp(.1,2),M(T,0,.64,0,1),"#ffffff"),p(Co(.025,.12,6),M(T,0,.64,.12,1,1,1,0,I/2),"#f08a24"),
      p(Cy(.08,.08,.11,10),M(T,0,.77,0,1),"#26283a"),p(Cy(.12,.12,.015,12),M(T,0,.72,0,1),"#26283a"),p(To(.12,.03,14),M(T,0,.55,0,1,1,1,0,I/2),"#d8343f"),
      p(new T.SphereGeometry(.015,5,4),M(T,-.035,.67,.09,1),"#1a1a22"),p(new T.SphereGeometry(.015,5,4),M(T,.035,.67,.09,1),"#1a1a22")];}),
    lantern:mk("lantern",function(){return [p(Bx(.24,.08,.24),M(T,0,.04,0,1),"#9a978f"),p(Cy(.05,.06,.3,6),M(T,0,.23,0,1),"#a9a69e"),
      p(Bx(.2,.16,.2),M(T,0,.46,0,1),"#b5b2aa"),p(Co(.2,.14,4),M(T,0,.61,0,1,1,1,I/4),"#8c8a83"),p(new T.SphereGeometry(.035,6,4),M(T,0,.7,0,1),"#8c8a83")];}),
    lamp:mk("lamp",function(){var m=pc("metal","#2f3038");return [p(Cy(.06,.08,.06),M(T,0,.03,0,1),m),p(Cy(.02,.025,.8,6),M(T,0,.43,0,1),m),
      p(Co(.11,.08,4),M(T,0,.98,0,1,1,1,I/4),m),p(Cy(.06,.06,.04),M(T,0,.85,0,1),m),p(Co(.12,.05,4),M(T,0,1,0,1,1,1,I/4),pc("cap",k==="winter"?"#f4f8ff":m))];}),
    spire:mk("spire",function(){var c=pc("spire",["#3a2f52","#463862","#2f2644"]);return [p(Co(.16,.7,7),M(T,0,.35,0,1),c[0]),p(Co(.09,.42,6),M(T,.15,.21,.05,1),c[1]),p(Co(.07,.3,6),M(T,-.12,.15,-.06,1),c[2])];}),
    rock:mk("rock",function(){return [p(new T.DodecahedronGeometry(.16,0),M(T,0,.08,0,1.3,.7,1),pc("rock",["#2e2541"])[0])];}),
    boulder:mk("boulder",function(){var c=pc("rock",["#7d7a76","#6a6762","#8a8680"]);return [p(new T.DodecahedronGeometry(.2,0),M(T,0,.12,0,1.3,.8,1.1),c[0]),
      p(new T.DodecahedronGeometry(.14,0),M(T,.24,.08,.05,1,.8,1,.5),c[1%c.length]),p(new T.DodecahedronGeometry(.1,0),M(T,-.2,.06,-.08,1,.9,1,1),c[2%c.length])];}),
    deadtree:mk("deadtree",function(){var t=pc("trunk","#3a2e36");return [p(Cy(.04,.08,.75,6),M(T,0,.37,0,1),t),p(Cy(.015,.035,.4,5),M(T,.14,.62,0,1,1,1,0,0,-.85),t),
      p(Cy(.015,.03,.34,5),M(T,-.12,.55,.04,1,1,1,.4,0,.8),t),p(Cy(.01,.02,.22,5),M(T,.02,.82,-.06,1,1,1,0,-.4,.2),t),p(Cy(.008,.015,.16,4),M(T,.27,.74,0,1,1,1,0,0,-.2),t)];}),
    grave:mk("grave",function(){var s=pc("stone","#77748a");return [p(Bx(.38,.06,.18),M(T,0,.03,0,1),"#55525f"),p(Bx(.3,.34,.08),M(T,0,.23,0,1),s),p(Cy(.15,.15,.08,12),M(T,0,.4,0,1,1,1,0,I/2),s),
      p(Bx(.16,.025,.01),M(T,0,.3,.045,1),"#4a4756"),p(Bx(.025,.12,.01),M(T,0,.3,.045,1),"#4a4756")];}),
    pumpkin:mk("pumpkin",function(){var a=[],c=["#e8731c","#f08428"];for(var i=0;i<6;i++){var an=i*I/3;a.push(p(Sp(.16),M(T,Math.cos(an)*.09,.17,Math.sin(an)*.09,1,.95,1),c[i%2]));}
      a.push(p(Cy(.022,.032,.1,6),M(T,0,.33,0,1,1,1,0,0,.25),"#4a6a22"));a.push(p(Sp(.05,0),M(T,.06,.31,.03,1.2,.4,.7),"#5a7a2a"));return a;}),
    palm:mk("palm",function(){var a=[],tx=0,ty=0,L=pc("palm",["#3f9a3a","#58b24a","#2f8a30"]);for(var i=0;i<6;i++){a.push(p(Cy(.045,.055,.19,7),M(T,tx,ty+.095,0,1,1,1,0,0,-.05*i),i%2?"#a07c50":"#8a6a44"));tx+=.03+i*.006;ty+=.18;}
      for(i=0;i<7;i++){var an=i*I*2/7+.3;a.push(p(Bx(.5,.015,.11),M(T,tx+Math.cos(an)*.22,ty-.04,-Math.sin(an)*.22,1,1,1,an,0,-.38),L[i%3]));}
      [[.05,-.06,.04],[-.04,-.07,.03],[0,-.06,-.05]].forEach(function(q){a.push(p(Sp(.045,0),M(T,tx+q[0],ty+q[1],q[2],1),"#6a4a24"));});return a;}),
    parasol:mk("parasol",function(){var a=[p(Cy(.014,.014,.95,6),M(T,0,.47,0,1),"#f4f1ea"),p(Sp(.03,0),M(T,0,1.07,0,1),"#f4f1ea")];
      for(var i=0;i<8;i++)a.push(p(new T.ConeGeometry(.48,.18,2,1,true,i*I/4,I/4),M(T,0,.95,0,1),i%2?pc("c2","#ffffff"):pc("c1","#ff5a5a")));
      a.push(p(Bx(.55,.012,.28),M(T,.1,.006,.25,1,1,1,.3),pc("c1","#ff5a5a")));return a;}),
    sandcastle:mk("sandcastle",function(){var s=pc("sand","#e3c48a"),d="#d2b070",a=[p(Bx(.5,.16,.4),M(T,0,.08,0,1),s)];
      [[-.2,-.15],[.2,-.15],[-.2,.15],[.2,.15]].forEach(function(q){a.push(p(Cy(.08,.09,.28,8),M(T,q[0],.14,q[1],1),d));a.push(p(Co(.09,.1,8),M(T,q[0],.33,q[1],1),s));});
      a.push(p(Cy(.11,.12,.3,8),M(T,0,.3,0,1),s));a.push(p(Co(.12,.14,8),M(T,0,.52,0,1),d));a.push(p(Cy(.006,.006,.2,4),M(T,0,.68,0,1),"#6a4a2a"));a.push(p(Bx(.1,.06,.005),M(T,.05,.74,0,1),"#ff5a5a"));return a;}),
    hut:mk("hut",function(){return [p(Bx(.5,.34,.44),M(T,0,.17,0,1),"#e0c28e"),p(Bx(.14,.22,.01),M(T,0,.11,.225,1),"#5a3a22"),p(Co(.44,.32,4),M(T,0,.5,0,1,1,1,I/4),"#b5894a"),
      p(Co(.46,.04,4),M(T,0,.35,0,1,1,1,I/4),"#9a7038"),p(Bx(.04,.34,.04),M(T,-.23,.17,.2,1),"#8a6236"),p(Bx(.04,.34,.04),M(T,.23,.17,.2,1),"#8a6236")];}),
    lighthouse:mk("lighthouse",function(){var a=[p(Sp(.3,0),M(T,0,.04,0,1,.3,1),"#6a6662")];for(var i=0;i<4;i++){var r0=.2-i*.018,r1=.2-(i+1)*.018;a.push(p(Cy(r1,r0,.22,12),M(T,0,.1+i*.22+.11,0,1),i%2?"#d23a3a":"#f4f1ea"));}
      a.push(p(Cy(.17,.17,.04,12),M(T,0,1.0,0,1),"#2a2a30"));a.push(p(Co(.14,.13,12),M(T,0,1.2,0,1),"#c23030"));a.push(p(Sp(.025,0),M(T,0,1.28,0,1),"#2a2a30"));return a;}),
    chips:mk("chips",function(){var cl=pc("chips",["#d63b3b","#2c6fd6","#1f9e5a","#e9b32a","#222222"]),a=[];
      [[0,0,9],[.2,.06,5],[-.16,.1,12],[.05,-.2,3]].forEach(function(s,si){for(var i=0;i<s[2];i++)a.push(p(Cy(.085,.085,.028,14),M(T,s[0]+(i%3-1)*.004,.015+i*.03,s[1],1),cl[(si*2+(i>s[2]/2?1:0))%cl.length]));});
      a.push(p(Cy(.085,.085,.028,14),M(T,.3,.03,-.15,1,1,1,0,.25,0),cl[3%cl.length]));return a;}),
    slot:mk("slot",function(){return [p(Bx(.46,.06,.36),M(T,0,.03,0,1),"#2a0a10"),p(Bx(.42,.68,.32),M(T,0,.4,0,1),pc("body","#a3122a")),p(Bx(.44,.14,.34),M(T,0,.8,0,1),"#d9a43a"),
      p(Bx(.44,.04,.22),M(T,0,.3,.08,1,1,1,0,.3),"#d9a43a"),p(Cy(.012,.012,.25,5),M(T,.25,.56,0,1),"#d8d8e0"),p(Sp(.035),M(T,.25,.7,0,1),"#e02a2a")];}),
    coral:mk("coral",function(){var c=pc("coral",["#ff7a8a","#ff9a5a","#ff6aa8"]),a=[p(Cy(.04,.06,.32,6),M(T,0,.16,0,1),c[0])];
      [[.12,.3,-.7],[-.1,.32,.6],[.05,.4,-.2],[-.04,.24,.9]].forEach(function(q,i){a.push(p(Cy(.022,.032,.28,6),M(T,q[0],q[1],(i%2?.04:-.04),1,1,1,i,0,q[2]),c[0]));a.push(p(Sp(.035,0),M(T,q[0]*2.1,q[1]+.12,(i%2?.06:-.06),1),c[2%c.length]));});
      a.push(p(Sp(.16),M(T,.26,.1,.1,1,.65,1),"#f2c14e"));for(var i=0;i<3;i++)a.push(p(Cy(.03,.035,.18+i*.06,6),M(T,-.24+i*.07,.1+i*.03,-.12,1),c[1%c.length]));return a;}),
    seaweed:mk("seaweed",function(){var a=[],cl=["#2f8f5a","#3aa86a","#1f7a4a"];[[0,0],[.12,.05],[-.1,-.06]].forEach(function(o,s){var x=o[0],y=0;for(var i=0;i<5;i++){var tl=(i%2?.18:-.18);a.push(p(Bx(.05,.2,.02),M(T,x,y+.1,o[1],1,1,1,s,0,tl),cl[(s+i)%3]));x+=Math.sin(-tl)*.2;y+=.19;}});return a;}),
    gear:mk("gear",function(){var b="#c8963c",b2="#a8782a",d="#3a2a1c",a=[p(Bx(.44,.05,.2),M(T,0,.025,0,1),d),p(Cy(.03,.03,.5,6),M(T,0,.27,-.02,1),d)];
      function gear(cx,cy,cz,R,n,c){a.push(p(Cy(R,R,.05,18),M(T,cx,cy,cz,1,1,1,0,I/2),c));a.push(p(Cy(R*.3,R*.3,.07,10),M(T,cx,cy,cz,1,1,1,0,I/2),d));
        for(var i=0;i<n;i++){var an=i*I*2/n;a.push(p(Bx(.06,.05,.05),M(T,cx+Math.cos(an)*(R+.02),cy+Math.sin(an)*(R+.02),cz,1,1,1,0,0,an),c));}
        for(i=0;i<4;i++){a.push(p(Bx(R*1.6,.02,.055),M(T,cx,cy,cz,1,1,1,0,0,i*I/4),c));}}
      gear(0,.55,0,.24,14,b);gear(.31,.33,.03,.12,9,b2);return a;}),
    pipe:mk("pipe",function(){var cu="#b8733a",d="#5a3a22",a=[p(Cy(.08,.08,.03,10),M(T,0,.015,0,1),d),p(Cy(.055,.055,.8,10),M(T,0,.41,0,1),cu),p(Cy(.075,.075,.03,10),M(T,0,.45,0,1),d),
      p(To(.12,.055,10,I/2),M(T,.12,.8,0,1,1,1,0,0,I/2),cu),p(Cy(.055,.055,.3,10),M(T,.27,.92,0,1,1,1,0,0,I/2),cu),
      p(To(.08,.012,16),M(T,0,.6,.075,1),"#c23a2a"),p(Bx(.16,.012,.012),M(T,0,.6,.075,1),"#c23a2a"),p(Bx(.012,.16,.012),M(T,0,.6,.075,1),"#c23a2a"),
      p(Cy(.065,.065,.03,14),M(T,0,.3,.065,1,1,1,0,I/2),"#f2ead8"),p(To(.065,.01,14),M(T,0,.3,.08,1),"#c8963c"),p(Bx(.008,.05,.005),M(T,.01,.31,.083,1,1,1,0,0,-.6),"#1a1a1a")];return a;}),
    telescope:mk("telescope",function(){var m="#2a2e3a",tb=pc("tube","#2a3a6a"),br="#c8a24a",a=[];for(var i=0;i<3;i++){var an=i*I*2/3;a.push(p(Cy(.012,.012,.6,5),M(T,Math.cos(an)*.1,.28,Math.sin(an)*.1,1,1,1,0,Math.sin(an)*.35,-Math.cos(an)*.35),m));}
      a.push(p(Sp(.045,0),M(T,0,.57,0,1),m));a.push(p(Cy(.045,.065,.62,10),M(T,.06,.66,0,1,1,1,0,0,-1.05),tb));
      a.push(p(Cy(.075,.075,.04,10),M(T,.3,.8,0,1,1,1,0,0,-1.05),br));a.push(p(Cy(.055,.055,.03,10),M(T,-.12,.55,0,1,1,1,0,0,-1.05),br));return a;}),
    dome:mk("dome",function(){return [p(Cy(.3,.31,.3,16),M(T,0,.15,0,1),"#e2e2ea"),p(new T.SphereGeometry(.3,16,8,0,I*2,0,I/2),M(T,0,.3,0,1),"#c4c8d6"),
      p(Bx(.08,.28,.05),M(T,0,.46,.2,1,1,1,0,-.75),"#1a1e2a"),p(Bx(.13,.18,.02),M(T,0,.09,.305,1),"#3a3e4a"),p(Cy(.32,.32,.02,16),M(T,0,.3,0,1),"#9aa0b0")];}),
    orbbase:mk("orbbase",function(){var s=pc("stone","#3a3450");return [p(Cy(.1,.13,.06,8),M(T,0,.03,0,1),s),p(Cy(.06,.09,.22,8),M(T,0,.17,0,1),s),p(Cy(.1,.07,.04,8),M(T,0,.3,0,1),s)];}),
    card:mk("card",function(){var pp=pc("pip","#c8102e");return [p(Bx(.3,.04,.14),M(T,0,.02,0,1),"#1a1416"),p(Bx(.52,.76,.022),M(T,0,.42,0,1,1,1,0,0,.06),"#f4efe6"),
      p(Bx(.46,.7,.024),M(T,0,.42,0,1,1,1,0,0,.06),"#ebe3d2"),p(new T.OctahedronGeometry(.1,0),M(T,-.024,.42,.02,.75,1,.2,0,0,.06),pp),
      p(new T.OctahedronGeometry(.035,0),M(T,-.17,.7,.015,.75,1,.2,0,0,.06),pp),p(new T.OctahedronGeometry(.035,0),M(T,.13,.14,.015,.75,1,.2,0,0,.06),pp)];}),
    spade:mk("spade",function(){var b="#18141a";return [p(Cy(.2,.24,.08,10),M(T,0,.04,0,1),"#5a0e18"),p(Co(.09,.22,8),M(T,0,.19,0,1),b),p(Sp(.15),M(T,-.11,.38,0,1),b),p(Sp(.15),M(T,.11,.38,0,1),b),
      p(Co(.21,.34,8),M(T,0,.62,0,1),b),p(To(.22,.012,16),M(T,0,.085,0,1,1,1,0,I/2),"#b8902e")];}),
    barrel:mk("barrel",function(){var w=pc("wood","#8a5a32"),d="#3a3a3a";return [p(Cy(.17,.17,.46,12),M(T,0,.23,0,1),w),p(Cy(.195,.195,.28,12),M(T,0,.23,0,1),w),
      p(To(.19,.012,14),M(T,0,.09,0,1,1,1,0,I/2),d),p(To(.19,.012,14),M(T,0,.37,0,1,1,1,0,I/2),d),p(Cy(.16,.16,.01,12),M(T,0,.462,0,1),"#6a4426")];}),
    crate:mk("crate",function(){var w="#b8894e",d="#8a6236",a=[p(Bx(.4,.4,.4),M(T,0,.2,0,1),w)];[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){a.push(p(Bx(.05,.41,.05),M(T,q[0]*.18,.2,q[1]*.18,1),d));a.push(p(Bx(.41,.05,.05),M(T,0,q[0]>0?.38:.02,q[1]*.18,1),d));});
      a.push(p(Bx(.05,.52,.02),M(T,0,.2,.205,1,1,1,0,0,.78),d));a.push(p(Bx(.02,.52,.05),M(T,.205,.2,0,1,1,1,0,.78,0),d));return a;}),
    chest:mk("chest",function(){var w="#7a4a26",g="#d9a43a";return [p(Bx(.46,.24,.3),M(T,0,.12,0,1),w),p(Bx(.48,.08,.32),M(T,0,.36,-.2,1,1,1,0,-1.1),w),
      p(Bx(.05,.25,.31),M(T,-.15,.12,0,1),g),p(Bx(.05,.25,.31),M(T,.15,.12,0,1),g),p(Bx(.08,.08,.02),M(T,0,.18,.16,1),g)];}),
    anchor:mk("anchor",function(){var m="#3a3c44";return [p(Cy(.03,.03,.72,8),M(T,0,.47,0,1),m),p(To(.06,.016,12),M(T,0,.87,0,1),m),p(Bx(.36,.04,.04),M(T,0,.72,0,1),m),
      p(To(.22,.032,14,I),M(T,0,.33,0,1,1,1,0,0,I),m),p(Co(.06,.12,4),M(T,-.22,.36,0,1),m),p(Co(.06,.12,4),M(T,.22,.36,0,1),m),p(Sp(.05,0),M(T,0,.11,0,1),m)];}),
    pins:mk("pins",function(){var a=[];[[0,0],[.13,.1],[-.13,.1],[0,.2]].forEach(function(q){a.push(p(Sp(.07),M(T,q[0],.13,q[1],1,1.6,1),"#f6f4f0"));a.push(p(Cy(.03,.045,.1,8),M(T,q[0],.27,q[1],1),"#f6f4f0"));
      a.push(p(Sp(.045),M(T,q[0],.33,q[1],1),"#f6f4f0"));a.push(p(To(.034,.008,10),M(T,q[0],.25,q[1],1,1,1,0,I/2),"#d23a3a"));a.push(p(To(.037,.008,10),M(T,q[0],.23,q[1],1,1,1,0,I/2),"#d23a3a"));});return a;}),
    windmill:mk("windmill",function(){var a=[p(Cy(.18,.2,.06,10),M(T,0,.03,0,1),"#9a9080"),p(Cy(.05,.1,.95,8),M(T,0,.5,0,1),"#ece4d4"),p(Cy(.045,.045,.08,8),M(T,0,.95,.08,1,1,1,0,I/2),"#c23a3a")];
      return a;}),   /* 날개는 AN.windmill 에서 따로 돌림 */
    stool:mk("stool",function(){var m="#3a3a40",a=[p(Cy(.14,.14,.05,12),M(T,0,.5,0,1),pc("seat","#8a2a2a")),p(To(.1,.008,12),M(T,0,.2,0,1,1,1,0,I/2),m)];
      for(var i=0;i<3;i++){var an=i*I*2/3;a.push(p(Cy(.012,.012,.5,5),M(T,Math.cos(an)*.09,.25,Math.sin(an)*.09,1,1,1,0,Math.sin(an)*.15,-Math.cos(an)*.15),m));}return a;}),
    cuerack:mk("cuerack",function(){var w="#5a3a22",a=[p(Bx(.46,.06,.14),M(T,0,.12,0,1),w),p(Bx(.46,.06,.06),M(T,0,.72,-.04,1),w),p(Bx(.04,.8,.04),M(T,-.21,.4,-.05,1),w),p(Bx(.04,.8,.04),M(T,.21,.4,-.05,1),w)];
      for(var i=0;i<5;i++){a.push(p(Cy(.009,.014,.78,5),M(T,-.14+i*.07,.5,0,1,1,1,0,-.05),"#d8b47a"));a.push(p(Cy(.009,.009,.04,5),M(T,-.14+i*.07,.9,-.02,1),"#2a5aa8"));}return a;}),
    plant:mk("plant",function(){var a=[p(Cy(.13,.1,.22,10),M(T,0,.11,0,1),"#c0603a"),p(Cy(.12,.12,.01,10),M(T,0,.22,0,1),"#3a2a1e")],gc=["#3a8a3e","#4a9e48","#2f7a34"];
      for(var i=0;i<8;i++){var an=i*.85;a.push(p(Sp(.1),M(T,Math.cos(an)*.09,.42+(i%3)*.08,Math.sin(an)*.09,.3,1.3,.12,-an,0,.45),gc[i%3]));}return a;}),
    floorlamp:mk("floorlamp",function(){var m="#2f2a26";return [p(Cy(.12,.14,.03,10),M(T,0,.015,0,1),m),p(Cy(.012,.012,.9,6),M(T,0,.46,0,1),m)];}),
    sofa:mk("sofa",function(){var f=pc("fab","#6a8aa8"),l="#8aa6c0",d="#3a2a22";return [p(Bx(.72,.18,.34),M(T,0,.15,0,1),f),p(Bx(.72,.3,.09),M(T,0,.36,-.13,1),f),
      p(Bx(.09,.26,.34),M(T,-.36,.24,0,1),f),p(Bx(.09,.26,.34),M(T,.36,.24,0,1),f),p(Bx(.3,.05,.26),M(T,-.16,.26,.03,1),l),p(Bx(.3,.05,.26),M(T,.16,.26,.03,1),l),
      p(Bx(.04,.06,.04),M(T,-.33,.03,.14,1),d),p(Bx(.04,.06,.04),M(T,.33,.03,.14,1),d),p(Bx(.04,.06,.04),M(T,-.33,.03,-.14,1),d),p(Bx(.04,.06,.04),M(T,.33,.03,-.14,1),d)];}),
    arcade:mk("arcade",function(){return [p(Bx(.4,.78,.36),M(T,0,.39,0,1),"#1a1430"),p(Bx(.42,.12,.38),M(T,0,.84,.01,1),"#2a1a50"),p(Bx(.42,.05,.18),M(T,0,.5,.2,1,1,1,0,.3),"#2a2a3a"),
      p(Cy(.008,.008,.06,5),M(T,-.08,.55,.22,1),"#1a1a1a"),p(Sp(.022,0),M(T,-.08,.59,.22,1),"#e02a2a"),p(Sp(.018,0),M(T,.06,.54,.24,1),"#ffd14f"),p(Sp(.018,0),M(T,.12,.54,.23,1),"#3ff0ff"),
      p(Bx(.01,.78,.37),M(T,-.205,.39,0,1),"#ff4fd8"),p(Bx(.01,.78,.37),M(T,.205,.39,0,1),"#3ff0ff")];}),
    neonbase:mk("neonbase",function(){return [p(Cy(.08,.1,.05,8),M(T,0,.025,0,1),"#1a1626"),p(Cy(.04,.04,.06,8),M(T,0,.07,0,1),"#2a2636")];}),
    cone:mk("cone",function(){return [p(Bx(.3,.03,.3),M(T,0,.015,0,1),"#e8601a"),p(Co(.12,.36,12),M(T,0,.21,0,1),"#ff6a1a"),p(Cy(.072,.09,.06,12),M(T,0,.2,0,1),"#f4f4f4")];}),
    ballrack:mk("ballrack",function(){var m="#4a4a52",a=[p(Bx(.03,.5,.3),M(T,-.32,.25,0,1),m),p(Bx(.03,.5,.3),M(T,.32,.25,0,1),m),p(Bx(.64,.03,.3),M(T,0,.1,0,1),m),p(Bx(.64,.03,.3),M(T,0,.33,0,1),m)];
      [[-.2,.21],[0,.21],[.2,.21],[-.1,.44],[.1,.44]].forEach(function(q,i){a.push(p(Sp(.1),M(T,q[0],q[1],0,1),i===3?"#f4f1ea":"#e8712a"));});return a;}),
    bench:mk("bench",function(){return [p(Bx(.8,.04,.2),M(T,0,.3,0,1),"#c8945a"),p(Bx(.04,.3,.18),M(T,-.33,.15,0,1),"#4a4a52"),p(Bx(.04,.3,.18),M(T,.33,.15,0,1),"#4a4a52")];}),
    cairn:mk("cairn",function(){var c=pc("c",["#7b55c7","#b598e6","#8a63c9","#dcc8ff"]),a=[],y=0;[.22,.18,.14,.1].forEach(function(r,i){a.push(p(Sp(r),M(T,(i%2?.02:-.02),y+r*.45,0,1,.45,.9,i),c[i%c.length]));y+=r*.9;});
      a.push(p(Sp(.07),M(T,.26,.04,.08,1,.5,1),c[1%c.length]));return a;}),
    /* ── 테마 대표 요소(작게 만든 것): 요트 시절 테마 그림에 있던 장면을 소품 크기로 ── */
    volcano:mk("volcano",function(){var a=[p(Cy(.13,.62,.62,9),M(T,0,.31,0,1),"#2c1416"),p(Cy(.64,.72,.06,9),M(T,0,.03,0,1),"#1a0c0c"),p(Cy(.11,.14,.05,9),M(T,0,.62,0,1),"#3a1a16")];
      for(var i=0;i<6;i++){var an=i*1.05+.3;a.push(p(new T.DodecahedronGeometry(.1,0),M(T,Math.cos(an)*.5,.08,-Math.sin(an)*.5,1,.6,1,an),i%2?"#20100e":"#2e1a16"));}return a;}),
    cabin:mk("cabin",function(){var w="#7a4a2a",a=[p(Bx(.56,.34,.42),M(T,0,.17,0,1),w)];for(var i=0;i<4;i++)a.push(p(Cy(.02,.02,.57,6),M(T,0,.04+i*.085,.215,1,1,1,0,0,I/2),"#5e3820"));
      a.push(p(Bx(.38,.04,.52),M(T,-.14,.44,0,1,1,1,0,0,.62),"#4a2c1a"));a.push(p(Bx(.38,.04,.52),M(T,.14,.44,0,1,1,1,0,0,-.62),"#4a2c1a"));
      a.push(p(Bx(.38,.05,.54),M(T,-.14,.47,0,1,1,1,0,0,.62),"#f4f8ff"));a.push(p(Bx(.38,.05,.54),M(T,.14,.47,0,1,1,1,0,0,-.62),"#f4f8ff"));
      a.push(p(Bx(.08,.22,.08),M(T,.15,.56,-.1,1),"#6a5a52"));a.push(p(Bx(.1,.03,.1),M(T,.15,.68,-.1,1),"#f4f8ff"));a.push(p(Bx(.12,.2,.01),M(T,-.14,.1,.215,1),"#3a2214"));return a;}),
    house:mk("house",function(){var c="#2e2438",r="#1c1626",a=[p(Bx(.52,.4,.36),M(T,0,.2,0,1),c),p(Co(.4,.24,4),M(T,0,.52,0,1,1,1,I/4),r),p(Bx(.26,.22,.24),M(T,-.06,.5,0,1),c),p(Co(.22,.2,4),M(T,-.06,.7,0,1,1,1,I/4),r),
      p(Cy(.07,.07,.62,8),M(T,.24,.31,-.06,1),c),p(Co(.1,.3,8),M(T,.24,.77,-.06,1),r),p(Bx(.12,.18,.01),M(T,0,.09,.185,1),"#140e1a")];
      [[-.36,-.06],[-.36,.08],[.36,-.06],[.36,.08]].forEach(function(q){a.push(p(Bx(.02,.16,.02),M(T,q[0],.08,q[1]+.2,1,1,1,0,0,q[0]*.3),"#3a3040"));});return a;}),
    ghost:mk("ghost",function(){var w="#eef0ff";return [p(Sp(.14,2),M(T,0,.2,0,1,1.05,1),w),p(new T.ConeGeometry(.14,.26,10,1,true),M(T,0,.0,0,1,1,1,0,I),w),
      p(new T.SphereGeometry(.022,6,4),M(T,-.05,.22,.125,1),"#1a1626"),p(new T.SphereGeometry(.022,6,4),M(T,.05,.22,.125,1),"#1a1626"),p(new T.SphereGeometry(.03,6,4),M(T,0,.14,.13,1,1,1.3,.5),"#1a1626")];}),
    ginkgo:mk("ginkgo",function(){var t="#5a3a26",L=["#f5c43a","#f2b52a","#ffd85a"];return [p(Cy(.04,.07,.5,7),M(T,0,.25,0,1),t),p(Co(.32,.42,8),M(T,0,.55,0,1),L[0]),p(Co(.26,.36,8),M(T,0,.78,0,1),L[1]),p(Co(.16,.28,8),M(T,0,.98,0,1),L[2])];}),
    leafpile:mk("leafpile",function(){var L=pc("leaf",["#e8572a","#f29b30","#d2402a","#f5c143","#e07a2a"]),a=[p(Sp(.22),M(T,0,.04,0,1.4,.45,1.1),L[0]),p(Sp(.15),M(T,.18,.04,.08,1,.5,1),L[1]),p(Sp(.13),M(T,-.2,.03,-.06,1,.45,1),L[3])];
      for(var i=0;i<9;i++){var an=i*.7;a.push(p(Bx(.06,.01,.05),M(T,Math.cos(an)*(.25+i*.02),.012,Math.sin(an)*(.2+i*.02),1,1,1,an),L[i%L.length]));}return a;}),
    cottage:mk("cottage",function(){var a=[];[[0,0,1,"#c8443a"],[.3,.16,.8,"#3a6ab8"],[-.28,.14,.75,"#d8823a"]].forEach(function(q){var s=q[2];
      a.push(p(Bx(.24*s,.2*s,.22*s),M(T,q[0],.1*s,q[1],1),"#f4efe2"));a.push(p(Co(.21*s,.15*s,4),M(T,q[0],.2*s+.075*s,q[1],1,1,1,I/4),q[3]));a.push(p(Bx(.05*s,.08*s,.01),M(T,q[0],.04*s,q[1]+.111*s,1),"#7a5a3a"));});return a;}),
    beachset:mk("beachset",function(){var a=[p(Bx(.5,.01,.26),M(T,0,.005,0,1,1,1,.2),"#ff5a7a")];for(var i=0;i<3;i++)a.push(p(Bx(.08,.012,.26),M(T,-.16+i*.16,.007,0,1,1,1,.2),"#ffffff"));
      a.push(p(Sp(.1,2),M(T,.36,.1,.12,1),"#ff4a3a"));a.push(p(To(.1,.014,16),M(T,.36,.1,.12,1,1,1,0,I/2),"#ffe14a"));a.push(p(To(.1,.014,16),M(T,.36,.1,.12,1),"#3a8aff"));
      a.push(p(Cy(.07,.055,.13,10),M(T,-.36,.065,.16,1),"#3a8aff"));a.push(p(To(.06,.006,10,I),M(T,-.36,.13,.16,1),"#2a2a3a"));return a;}),
    sailboat:mk("sailboat",function(){return [p(Bx(.46,.1,.16),M(T,0,.07,0,1),"#f4f1ea"),p(Co(.08,.16,4),M(T,.3,.07,0,1,.62,1,I/4,0,-I/2),"#f4f1ea"),p(Bx(.48,.03,.17),M(T,0,.025,0,1),"#2a5aa8"),
      p(Cy(.012,.012,.62,6),M(T,-.02,.43,0,1),"#5a4632"),p(new T.CylinderGeometry(0,.22,.5,3),M(T,.08,.42,0,1,1,.12,0),"#ffffff"),p(Bx(.08,.05,.005),M(T,-.02,.76,0,1),"#e23a3a")];}),
    roulette:mk("roulette",function(){var a=[p(Cy(.06,.1,.36,10),M(T,0,.18,0,1),"#3a1a10"),p(Cy(.36,.36,.05,20),M(T,0,.38,0,1),"#5a2a16"),p(To(.33,.03,22),M(T,0,.42,0,1,1,1,0,I/2),"#c8963c")];return a;}),
    wreck:mk("wreck",function(){var w="#5a4030",d="#3a2a20",a=[p(Bx(.72,.22,.28),M(T,0,.06,0,1,1,1,.2,.25,.22),w),p(Bx(.18,.16,.28),M(T,-.32,.16,-.02,1,1,1,.2,.25,.22),d),
      p(Cy(.022,.03,.5,6),M(T,.05,.36,0,1,1,1,0,0,-.5),d),p(Cy(.016,.02,.22,6),M(T,.3,.24,.05,1,1,1,0,.4,.9),d)];
      for(var i=0;i<4;i++)a.push(p(Bx(.03,.28,.03),M(T,.18+i*.07,.18,.12,1,1,1,0,0,.2+i*.05),"#4a3426"));
      a.push(p(Sp(.05,0),M(T,-.1,.2,.14,1),"#3a7a5a"));a.push(p(Sp(.04,0),M(T,.12,.15,.15,1),"#2f8f5a"));return a;}),
    sclock:mk("sclock",function(){var b="#c8963c",d="#3a2a1c";return [p(Bx(.36,.05,.2),M(T,0,.025,0,1),d),p(Bx(.07,.4,.07),M(T,0,.25,0,1),d),p(To(.27,.035,22),M(T,0,.72,0,1),b),
      p(Cy(.25,.25,.02,24),M(T,0,.72,-.02,1,1,1,0,I/2),"#f2ead8"),p(Cy(.03,.03,.04,10),M(T,0,.72,.01,1,1,1,0,I/2),d)].concat((function(){var q=[];for(var i=0;i<12;i++){var an=i*I/6;q.push(p(Bx(.015,i%3?.03:.05,.01),M(T,Math.sin(an)*.21,.72+Math.cos(an)*.21,.0,1,1,1,0,0,-an),d));}return q;})());}),
    planet:mk("planet",function(){return [p(Cy(.08,.11,.05,8),M(T,0,.025,0,1),"#2a2238")];}),
    ship:mk("ship",function(){return shipParts(false);}),
    pship:mk("pship",function(){return shipParts(true);}),
    tentacle:mk("tentacle",function(){var a=[],c="#4a2a4a",s="#d8a8c8",x=0,y=0,r=.08;for(var i=0;i<9;i++){a.push(p(Sp(r,1),M(T,x,y+r,0,1),c));if(i%2)a.push(p(Sp(r*.35,0),M(T,x+r*.7,y+r,r*.6,1),s));var an=.15+i*.16;x+=Math.sin(an)*r*1.3;y+=Math.cos(an)*r*1.4;r*=.88;}return a;}),
    bhole:mk("bhole",function(){var c=pc("rock",["#3a3640","#2a2730"]);return [p(new T.DodecahedronGeometry(.16,0),M(T,0,.08,0,1.4,.6,1.1),c[0]),p(new T.DodecahedronGeometry(.1,0),M(T,.2,.06,.06,1,.7,1),c[1%c.length])];}),
    bigsakura:mk("bigsakura",function(){var t="#5a3a2c",L=["#ffb0cb","#ffc6da","#ff9fbe","#ffd9e6"],a=[p(Cy(.06,.11,.6,7),M(T,0,.3,0,1),t),p(Cy(.03,.05,.4,6),M(T,.16,.6,0,1,1,1,0,0,-.8),t),p(Cy(.03,.05,.38,6),M(T,-.16,.6,.02,1,1,1,0,0,.8),t)];
      [[0,.95,0,.34],[.3,.82,.05,.26],[-.3,.82,-.04,.26],[.15,1.08,.1,.22],[-.14,1.05,-.1,.22],[0,.8,.24,.22],[0,.82,-.24,.2]].forEach(function(q,i){a.push(p(Sp(q[3]),M(T,q[0],q[1],q[2],1,.8,1),L[i%L.length]));});
      [[.46,.6,.05],[-.44,.62,-.02],[.2,.6,.26],[-.24,.6,-.24]].forEach(function(q,i){a.push(p(Co(.07,.32,6),M(T,q[0],q[1],q[2],1,1,1,0,I),L[(i+1)%L.length]));});return a;}),
    pond:mk("pond",function(){var a=[p(Cy(.42,.42,.016,22),M(T,0,.008,0,1,1,.7),"#8ecae8"),p(Cy(.3,.3,.018,20),M(T,-.04,.01,0,1,1,.6),"#a8daf0")];
      for(var i=0;i<11;i++){var an=i*I*2/11;a.push(p(new T.DodecahedronGeometry(.05,0),M(T,Math.cos(an)*.44,.02,Math.sin(an)*.31,1,.6,1,an),i%2?"#9a968e":"#b4b0a6"));}
      a.push(p(Cy(.05,.05,.01,10),M(T,.1,.02,.06,1),"#5aa84a"));a.push(p(Cy(.04,.04,.01,10),M(T,-.12,.02,-.05,1),"#5aa84a"));a.push(p(Sp(.025,0),M(T,.1,.035,.06,1),"#ffc6da"));return a;}),
    dartboard:mk("dartboard",function(){var a=[p(Bx(.3,.04,.14),M(T,0,.02,0,1),"#2a1a10"),p(Bx(.05,.5,.05),M(T,0,.27,-.04,1),"#3a2414")];
      [[.24,"#1a1a1a"],[.2,"#f2e6c8"],[.17,"#c8282a"],[.14,"#1a1a1a"],[.11,"#f2e6c8"],[.07,"#1f8a4a"],[.03,"#c8282a"]].forEach(function(q,i){a.push(p(Cy(q[0],q[0],.03,22),M(T,0,.68,i*.004,1,1,1,0,I/2),q[1]));});
      a.push(p(Cy(.006,.004,.14,5),M(T,.05,.7,.09,1,1,1,0,I/2-.3),"#c8c8d0"));a.push(p(Co(.02,.05,3),M(T,.05,.72,.16,1,1,1,0,-I/2+.3),"#e23a3a"));return a;}),
    bball:mk("bball",function(){return [p(Bx(.4,.05,.22),M(T,0,.025,0,1),"#3a3a44"),p(Bx(.4,.08,.02),M(T,0,.08,.1,1),"#4a4a54"),p(Bx(.4,.08,.02),M(T,0,.08,-.1,1),"#4a4a54"),
      p(Sp(.13,2),M(T,-.08,.18,0,1),"#2a4ab8"),p(new T.SphereGeometry(.018,6,4),M(T,-.06,.27,.08,1),"#0c1430"),p(new T.SphereGeometry(.018,6,4),M(T,-.02,.26,.09,1),"#0c1430"),p(new T.SphereGeometry(.02,6,4),M(T,-.04,.22,.115,1),"#0c1430"),
      p(Sp(.11,2),M(T,.16,.16,0,1),"#c82a5a")];}),
    flag:mk("flag",function(){return [p(Cy(.06,.08,.04,8),M(T,0,.02,0,1),"#e8e2d4"),p(Cy(.012,.012,.95,6),M(T,0,.48,0,1),"#e8e2d4")];}),
    ptable:mk("ptable",function(){var w="#5a3420",a=[p(Bx(.74,.06,.44),M(T,0,.36,0,1),w),p(Bx(.66,.02,.36),M(T,0,.4,0,1),"#1f7a4a")];
      [[-.32,-.18],[.32,-.18],[-.32,.18],[.32,.18]].forEach(function(q){a.push(p(Bx(.06,.34,.06),M(T,q[0],.17,q[1],1),w));});
      [[.1,0,"#f4f1ea"],[-.14,.04,"#e8c22a"],[-.18,-.05,"#c8282a"],[-.2,.08,"#2a4ab8"],[-.22,-.01,"#1a1a1a"],[.04,-.1,"#2a8a4a"]].forEach(function(q){a.push(p(Sp(.025,1),M(T,q[0],.435,q[1],1),q[2]));});
      a.push(p(Cy(.006,.01,.6,5),M(T,.32,.47,.06,1,1,1,0,0,I/2-.08),"#d8b47a"));return a;}),
    ludo:mk("ludo",function(){var a=[p(Cy(.3,.3,.035,18),M(T,0,.36,0,1),"#8a5a34"),p(Cy(.04,.05,.34,8),M(T,0,.18,0,1),"#6a4426"),p(Cy(.14,.16,.03,12),M(T,0,.015,0,1),"#6a4426"),
      p(Bx(.3,.012,.3),M(T,-.02,.385,0,1),"#f4efe2")];
      [[-1,-1,"#d23a3a"],[1,-1,"#2a8a4a"],[-1,1,"#2a6ad8"],[1,1,"#e8c22a"]].forEach(function(q){a.push(p(Bx(.1,.014,.1),M(T,-.02+q[0]*.09,.388,q[1]*.09,1),q[2]));a.push(p(Co(.02,.06,8),M(T,-.02+q[0]*.09,.42,q[1]*.09,1),q[2]));});
      a.push(p(Cy(.045,.035,.06,10),M(T,.2,.415,.12,1),"#ffffff"));a.push(p(To(.022,.006,8),M(T,.25,.42,.12,1),"#ffffff"));a.push(p(Cy(.07,.07,.006,12),M(T,.2,.386,.12,1),"#ffffff"));return a;}),
    ahockey:mk("ahockey",function(){var a=[p(Bx(.74,.1,.42),M(T,0,.36,0,1),"#1a1430"),p(Bx(.66,.01,.34),M(T,0,.415,0,1),"#e8f0ff"),p(Bx(.01,.012,.34),M(T,0,.42,0,1),"#ff4fd8")];
      [[-.3,-.15],[.3,-.15],[-.3,.15],[.3,.15]].forEach(function(q){a.push(p(Bx(.05,.32,.05),M(T,q[0],.16,q[1],1),"#2a2040"));});
      a.push(p(Cy(.03,.03,.012,12),M(T,.05,.426,.04,1),"#1a1a1a"));a.push(p(Cy(.045,.045,.03,12),M(T,-.22,.435,0,1),"#e23a3a"));a.push(p(Cy(.045,.045,.03,12),M(T,.24,.435,-.05,1),"#2a6ad8"));return a;}),
    pingtable:mk("pingtable",function(){var a=[p(Bx(.74,.03,.42),M(T,0,.36,0,1),"#2a5aa8"),p(Bx(.74,.032,.012),M(T,0,.361,0,1),"#ffffff"),p(Bx(.01,.08,.44),M(T,0,.41,0,1),"#e8e8ee")];
      [[-.3,-.17],[.3,-.17],[-.3,.17],[.3,.17]].forEach(function(q){a.push(p(Bx(.03,.35,.03),M(T,q[0],.17,q[1],1),"#2a2a30"));});
      a.push(p(Cy(.06,.06,.012,12),M(T,.22,.385,.1,1),"#d23a3a"));a.push(p(Sp(.02,1),M(T,-.1,.5,0,1),"#ffffff"));return a;})
  };
  /* 빛나는 부분(따로 그림) */
  var GL={
    lantern:function(){return {g:C.lw||(C.lw=Bx(.13,.1,.13)),y:.46,c:"#ffd27a"};},
    lamp:function(){return {g:C.lp||(C.lp=Bx(.1,.11,.1)),y:.91,c:pc("light","#ffc56b")};},
    crystal:function(){return {g:C.cr||(C.cr=merge(T,[p(new T.OctahedronGeometry(.12,0),M(T,0,.32,0,1,3,1),"#ffffff"),p(new T.OctahedronGeometry(.08,0),M(T,.13,.2,.04,1,2.6,1,0,0,-.45),"#ffffff"),p(new T.OctahedronGeometry(.07,0),M(T,-.12,.17,-.03,1,2.4,1,0,0,.5),"#ffffff"),p(new T.OctahedronGeometry(.05,0),M(T,.02,.1,.13,1,2,1,0,.6,0),"#ffffff")])),y:0,c:pc("cry","#3ff0dc"),hy:.24,hs:.9};},
    crystal2:function(){return {g:C.cr2||(C.cr2=merge(T,[p(new T.OctahedronGeometry(.1,0),M(T,0,.28,0,1,3,1),"#ffffff"),p(new T.OctahedronGeometry(.07,0),M(T,.1,.16,-.05,1,2.4,1,0,0,-.5),"#ffffff"),p(new T.OctahedronGeometry(.06,0),M(T,-.1,.14,.05,1,2.2,1,0,0,.55),"#ffffff")])),y:0,c:pc("cry2","#b48cff"),hy:.24,hs:.9};},
    pumpkin:function(){return {g:C.pf||(C.pf=merge(T,[p(Co(.035,.05,3),M(T,-.065,.22,.245,1,1,.5,0,I/2),"#ffffff"),p(Co(.035,.05,3),M(T,.065,.22,.245,1,1,.5,0,I/2),"#ffffff"),p(Bx(.15,.03,.03),M(T,0,.12,.25,1),"#ffffff"),p(Bx(.03,.03,.03),M(T,-.045,.145,.25,1),"#ffffff"),p(Bx(.03,.03,.03),M(T,.045,.145,.25,1),"#ffffff")])),y:0,c:"#ffb03a",hy:.17,hs:.75,hz:.26};},
    lighthouse:function(){return {g:C.lh||(C.lh=Cy(.1,.1,.14,10)),y:1.09,c:"#fff0b0",hs:.9};},
    slot:function(){return {g:C.sl||(C.sl=Bx(.3,.22,.02)),y:.56,c:"#ffd86b",hz:.17,hs:.55,zz:.165};},
    orb:function(){return {g:C.ob||(C.ob=Sp(.13,2)),y:.45,c:pc("orb","#ff8ad8"),hs:1.1,base:"orbbase"};},
    chest:function(){return {g:C.cg||(C.cg=merge(T,[p(Cy(.04,.04,.015,10),M(T,-.08,.25,0,1),"#ffffff"),p(Cy(.04,.04,.015,10),M(T,.02,.255,.05,1,1,1,0,.3),"#ffffff"),p(Cy(.04,.04,.015,10),M(T,.1,.25,-.04,1),"#ffffff"),p(Sp(.05,0),M(T,0,.27,-.04,1),"#ffffff"),p(Bx(.4,.02,.24),M(T,0,.245,0,1),"#ffffff")])),y:0,c:"#ffd45a",hy:.3,hs:.7};},
    floorlamp:function(){return {g:C.fl||(C.fl=Cy(.1,.16,.18,12)),y:.95,c:pc("light","#ffe2a8"),hs:.8};},
    arcade:function(){return {g:C.ac||(C.ac=Bx(.3,.24,.02)),y:.66,c:pc("scr","#3ff0ff"),hs:.55,hz:.19,zz:.185,rx:-.15};},
    neonpole:function(){return {g:C.np||(C.np=Cy(.025,.025,.9,8)),y:.55,c:pc("neon","#ff4fd8"),hs:.7,base:"neonbase"};},
    volcano:function(){return {g:C.vg||(C.vg=merge(T,(function(){var q=[p(Cy(.1,.1,.02,10),M(T,0,.65,0,1),"#ffffff")];[.4,2.3,4.3].forEach(function(an,i){var r=.38+.02,L=.62;q.push(p(Bx(.045,L,.015),M(T,Math.cos(an)*r,.3,-Math.sin(an)*r,1,1,1,an,0,.66),"#ffffff"));});return q;})())),y:0,c:"#ff7a2a",hy:.7,hs:1};},
    cabin:function(){return {g:C.cbw||(C.cbw=merge(T,[p(Bx(.12,.1,.01),M(T,.12,.2,.216,1),"#ffffff"),p(Bx(.01,.1,.12),M(T,-.281,.2,0,1),"#ffffff")])),y:0,c:"#ffd27a",hy:.2,hz:.24,hs:.55};},
    house:function(){return {g:C.hw||(C.hw=merge(T,[p(Bx(.08,.08,.01),M(T,-.16,.25,.185,1),"#ffffff"),p(Bx(.08,.08,.01),M(T,.12,.25,.185,1),"#ffffff"),p(Bx(.06,.06,.01),M(T,-.06,.52,.125,1),"#ffffff"),p(Bx(.04,.07,.01),M(T,.24,.5,.012,1),"#ffffff")])),y:0,c:"#ffb03a",hy:.3,hz:.2,hs:.7};},
    bhole:function(){return {g:C.bhr||(C.bhr=To(.3,.035,28)),y:.55,c:"#ffb060",hs:1.4,rx:I/2-.35};},
    ahockey:function(){return {g:C.ahr||(C.ahr=merge(T,[p(Bx(.7,.02,.02),M(T,0,.425,.18,1),"#ffffff"),p(Bx(.7,.02,.02),M(T,0,.425,-.18,1),"#ffffff"),p(Bx(.02,.02,.38),M(T,.34,.425,0,1),"#ffffff"),p(Bx(.02,.02,.38),M(T,-.34,.425,0,1),"#ffffff")])),y:0,c:pc("scr","#3ff0ff"),hy:.45,hs:.7};},
    planet:function(){return {g:C.plo||(C.plo=Sp(.04,1)),y:.32,c:pc("orb","#ff8ad8"),hs:.35,base:"planet"};}
  };
  /* 배 한 척(대항해 범선·검은 해적선 공용): 뱃머리가 +x */
  function shipParts(pir){var h=pir?"#1e1816":"#7a4a26",h2=pir?"#2e2420":"#5a3418",sl=pir?"#4a4646":"#f4efe2",a=[p(Bx(.6,.16,.18),M(T,0,.12,0,1),h),p(Bx(.18,.12,.18),M(T,-.24,.26,0,1),h2),
      p(Co(.09,.2,4),M(T,.39,.12,0,1,.8,1,I/4,0,-I/2),h),p(Bx(.62,.02,.19),M(T,0,.205,0,1),pir?"#3a2a20":"#c8963c")];
    [[-.12,.62],[.04,.72],[.2,.55]].forEach(function(q){a.push(p(Cy(.01,.012,q[1],6),M(T,q[0],.2+q[1]/2,0,1),"#3a2a1c"));
      a.push(p(Bx(.18,.15,.015),M(T,q[0],.2+q[1]*.45,.012,1,1,1,0,0,pir?.08:0),sl));a.push(p(Bx(.14,.12,.015),M(T,q[0],.2+q[1]*.78,.012,1,1,1,0,0,pir?-.1:0),sl));});
    a.push(p(Bx(.09,.05,.005),M(T,.05,.94,0,1),pir?"#111111":"#d23a3a"));if(pir)a.push(p(Sp(.012,0),M(T,.05,.94,.005,1),"#f4f1ea"));return a;}
  function smoke(g,x,y,z,c,s,n){for(var i=0;i<n;i++){var o=new T.Mesh(C.puff||(C.puff=Sp(1,1)),new T.MeshBasicMaterial({color:c,transparent:true,opacity:0,depthWrite:false,fog:false}));g.add(o);
      g.userData.an.push({o:o,t:"smoke",x:x,y:y,z:z,s:s,off:i/n,sp:.11,h:.6,dx:.14,op:.45});}}
  function spinG(g,key,fn,x,y,z,ax,sp,mat,par){var piv=new T.Group();piv.position.set(x,y,z);var inner=new T.Mesh(C[key]||(C[key]=merge(T,fn())),mat||std());piv.add(inner);
      (par||g).add(piv);g.userData.an.push({o:inner,t:"spin",ax:ax,sp:sp});return inner;}
  var AN={
    volcano:function(g){smoke(g,0,.68,0,"#4a3a3a",.12,3);},
    cabin:function(g){smoke(g,.15,.72,-.1,"#e8eef8",.07,3);},
    ghost:function(g){var m=g.children[0];m.position.y=.14;g.userData.an.push({o:m,t:"bob",y0:.14,a:.06,sp:1.6,ph:Math.random()*6});},
    roulette:function(g){spinG(g,"rlw",function(){var q=[p(Cy(.3,.3,.03,24),M(T,0,0,0,1),"#3a1a10"),p(Co(.06,.08,8),M(T,0,.05,0,1),"#d9a43a")];
        for(var i=0;i<16;i++){var an=i*I/8;q.push(p(Bx(.1,.012,.05),M(T,Math.cos(an)*.22,.017,-Math.sin(an)*.22,1,1,1,an),i===0?"#1f9e5a":i%2?"#c8102e":"#141012"));}
        for(i=0;i<4;i++)q.push(p(Bx(.3,.012,.012),M(T,0,.03,0,1,1,1,i*I/4),"#d9a43a"));return q;},0,.42,0,"y",1.1);
      spinG(g,"rlb2",function(){return [p(Sp(.022,1),M(T,.27,.04,0,1),"#ffffff")];},0,.42,0,"y",-2.2);},
    windmill:function(g){spinG(g,"wmr",function(){var q=[];for(var i=0;i<4;i++){var an=i*I/2+.35;q.push(p(Bx(.07,.4,.015),M(T,Math.sin(-an)*.22,Math.cos(an)*.22,0,1,1,1,0,0,an),i%2?"#ffffff":"#f4f0e6"));}return q;},0,.95,.13,"z",.9);},
    sclock:function(g){spinG(g,"scg",function(){var q=[p(Cy(.13,.13,.02,16),M(T,0,0,0,1,1,1,0,I/2),"#a8782a")];for(var i=0;i<12;i++){var an=i*I/6;q.push(p(Bx(.03,.03,.02),M(T,Math.cos(an)*.14,Math.sin(an)*.14,0,1,1,1,0,0,an),"#a8782a"));}return q;},.24,.5,-.06,"z",-.5);
      spinG(g,"sch",function(){return [p(Bx(.02,.13,.008),M(T,0,.065,0,1),"#1a1410")];},0,.72,.012,"z",-.05);
      spinG(g,"scm",function(){return [p(Bx(.014,.19,.008),M(T,0,.095,0,1),"#1a1410")];},0,.72,.02,"z",-.6);},
    planet:function(g){var piv=new T.Group();piv.position.y=.58;g.add(piv);
      piv.add(new T.Mesh(C.plb||(C.plb=merge(T,[p(Sp(.2,2),M(T,0,0,0,1),"#3a2a5a"),p(Sp(.1,1),M(T,.06,.08,.1,1,.4,1),"#5a3a7a"),p(To(.32,.025,28),M(T,0,0,0,1,1,1,0,I/2-.4,.2),"#ff9ad8"),p(To(.27,.015,28),M(T,0,0,0,1,1,1,0,I/2-.4,.2),"#ffc87a")])),std()));
      g.userData.an.push({o:piv,t:"bob",y0:.58,a:.04,sp:.9,ph:0});
      var orb=new T.Group();orb.position.y=.58;g.add(orb);g.userData.an.push({o:orb,t:"spin",ax:"y",sp:.7});
      var gl=g.children.filter(function(c){return c.material&&c.material.emissive;})[0];if(gl){g.remove(gl);gl.position.set(.38,0,0);orb.add(gl);}
      var h=g.children.filter(function(c){return c.isSprite;})[0];if(h){g.remove(h);h.position.set(.38,0,0);orb.add(h);}},
    tentacle:function(g){var m=g.children[0];g.userData.an.push({o:m,t:"sway",ax:"z",a:.18,sp:.9,ph:Math.random()*6});},
    bhole:function(g){var piv=new T.Group();piv.position.y=.55;piv.rotation.x=.35;g.add(piv);
      piv.add(new T.Mesh(C.bhs||(C.bhs=Sp(.15,2)),C.bhm||(C.bhm=new T.MeshBasicMaterial({color:"#000000",fog:false}))));
      spinG(g,"bhk",function(){var q=[];for(var i=0;i<5;i++){var an=i*1.25;q.push(p(Sp(.03+.01*(i%2),0),M(T,Math.cos(an)*.3,0,Math.sin(an)*.3,1),"#ffffff"));}return q;},0,0,0,"y",1.3,glowMat("#ffd8a0"),piv);},
    galaxy:function(g){var piv=new T.Group();piv.position.y=.55;piv.rotation.x=.5;g.add(piv);g.userData.an.push({o:piv,t:"bob",y0:.55,a:.04,sp:.8,ph:1});
      spinG(g,"glx",function(){var q=[p(Sp(.07,1),M(T,0,0,0,1),"#ffffff")];for(var arm=0;arm<3;arm++)for(var i=1;i<11;i++){var r=i*.032,an=arm*I*2/3+i*.42;q.push(p(new T.OctahedronGeometry(.022-i*.0012,0),M(T,Math.cos(an)*r,0,Math.sin(an)*r,1),"#ffffff"));}return q;},0,0,0,"y",.5,glowMat("#ffe08a"),piv);
      spinG(g,"glx2",function(){var q=[];for(var i=0;i<16;i++){var an=i*.9,r=.08+i*.018;q.push(p(new T.OctahedronGeometry(.012,0),M(T,Math.cos(an)*r,.01,Math.sin(an)*r,1),"#ffffff"));}return q;},0,0,0,"y",.5,glowMat("#5ae0ff"),piv);
      var h=halo("#ffe08a");h.position.y=.55;h.scale.setScalar(.9);g.add(h);},
    flag:function(g){var piv=new T.Group();piv.position.set(0,.86,0);g.add(piv);var m=new T.Mesh(C.flg||(C.flg=merge(T,[p(Bx(.26,.16,.01),M(T,.13,0,0,1),"#e23a3a"),p(Bx(.08,.05,.012),M(T,.13,0,0,1),"#ffffff")])),std());piv.add(m);
      g.userData.an.push({o:piv,t:"sway",ax:"y",a:.35,sp:2.2,ph:0});},
    ludo:function(g){smoke(g,.2,.47,.12,"#ffffff",.025,3);g.userData.an.forEach(function(q){q.h=.25;q.dx=.03;q.op=.4;q.sp=.22;});}
  };
  var make=function(type){
    var g=new T.Group(),gl=GL[type],b=B[type]||(gl&&gl().base?B[gl().base]:null);
    if(b)g.add(new T.Mesh(b(),std()));
    if(type==="crystal"||type==="crystal2")g.add(new T.Mesh(B.rock(),std()));
    if(gl){var d=gl(),m=new T.Mesh(d.g,glowMat(d.c));m.position.set(0,d.y,d.zz||0);if(d.rx)m.rotation.x=d.rx;g.add(m);
      var h=halo(d.c);h.position.set(0,d.y+(d.hy||0),d.hz||0);h.scale.setScalar(d.hs||.6);g.add(h);g.userData.glow=[m.material,h.material];}
    if(AN[type]){g.userData.an=[];AN[type](g);}
    return noRay(g);
  };
  /* ── 하늘을 지나가는 것(요트 시절 그림의 용·산타 썰매 등): x 가 앞, y 가 위, z 가 카메라 쪽. 날개는 따로 두어 접었다 폄 ── */
  function bas(){return C.bas||(C.bas=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));}
  function pt(G,key,fn,x,y,z,an,mat){var m=new T.Mesh(C[key]||(C[key]=merge(T,fn())),mat||bas());m.position.set(x||0,y||0,z||0);G.add(m);if(an){an.o=m;G.userData.w.push(an);}return m;}
  function wingF(w,h,c,rz,tip){return function(){var q=[p(new T.CylinderGeometry(0,w,h,3),M(T,0,h/2,0,1,1,.12,0,0,rz||0),c)];if(tip)q.push(p(new T.CylinderGeometry(0,w*.35,h*.3,3),M(T,-Math.sin(rz||0)*h*.85,h*.85*Math.cos(rz||0),0,1,1,.14,0,0,rz||0),tip));return q;};}
  function bird(G,k,x,y,z,ph,c){var b=new T.Group();b.position.set(x,y,z);G.add(b);var g2={userData:G.userData,add:function(o){b.add(o);}};
    if(k==="goose"){pt(g2,"fgo",function(){return [p(Sp(.06,1),M(T,0,0,0,1.8,.7,.7),"#8a8478"),p(Cy(.012,.015,.12,6),M(T,.13,.035,0,1,1,1,0,0,-1.2),"#1a1a1a"),p(Sp(.022,1),M(T,.2,.06,0,1),"#1a1a1a"),p(Sp(.012,0),M(T,.205,.05,.015,1),"#ffffff"),p(Co(.03,.07,4),M(T,-.13,0,0,1,1,1,0,0,I/2),"#3a3632")];});
      pt(g2,"fgw",wingF(.09,.2,"#6a645a",.35,"#3a3632"),0,.02,.01,{k:"flap",r:8,ph:ph});}
    else if(k==="gull"){pt(g2,"fgl",function(){return [p(Sp(.05,1),M(T,0,0,0,1.8,.7,.7),"#ffffff"),p(Sp(.03,1),M(T,.09,.025,0,1),"#ffffff"),p(Co(.009,.035,4),M(T,.13,.02,0,1,1,1,0,0,-I/2),"#ffb02a"),p(Co(.025,.06,4),M(T,-.11,0,0,1,1,1,0,0,I/2),"#d8dce4")];});
      pt(g2,"fglw",wingF(.07,.22,"#e8ecf2",.45,"#3a3a44"),0,.02,.01,{k:"flap",r:7,ph:ph});}
    else if(k==="bat"){pt(g2,"fbt",function(){return [p(Sp(.04,1),M(T,0,0,0,1.2,1,1),"#1a1420"),p(Co(.012,.035,4),M(T,.02,.045,0,1),"#1a1420"),p(Co(.012,.035,4),M(T,-.02,.045,0,1),"#1a1420")];});
      pt(g2,"fbtw",wingF(.1,.13,"#2e1a3a",-.2),0,.01,.01,{k:"flap",r:13,ph:ph});}
    else if(k==="fly"){pt(g2,"fbf",function(){return [p(Cy(.007,.007,.07,5),M(T,0,0,0,1,1,1,0,0,I/2),"#2a2a2a")];});
      pt(g2,"fbw"+c,wingF(.05,.08,c,-.25),0,0,.005,{k:"flap",r:15,ph:ph,lo:.15});}
    else if(k==="fish"){pt(g2,"ffs"+c,function(){return [p(Sp(.04,1),M(T,0,0,0,1.8,.9,.6),c),p(Co(.03,.05,4),M(T,-.09,0,0,1,1,.4,0,0,I/2),c),p(Sp(.008,0),M(T,.05,.01,.02,1),"#1a1a1a")];});
      G.userData.w.push({o:b,k:"bob",r:2.5,ph:ph,a:.03,y0:y});}
    return b;}
  var FL={
    dragon:function(G){pt(G,"fdr",function(){var d="#7a1a14";return [p(Sp(.18,1),M(T,0,0,0,1.6,.75,.7),d),p(Sp(.14,1),M(T,.02,-.05,.03,1.5,.5,.6),"#d8843a"),
        p(Cy(.05,.08,.34,6),M(T,.3,.11,0,1,1,1,0,0,-1.0),d),p(Bx(.18,.09,.1),M(T,.47,.21,0,1),d),p(Bx(.1,.055,.08),M(T,.58,.19,0,1),d),
        p(Co(.02,.1,4),M(T,.42,.29,.03,1,1,1,0,0,.8),"#e8d8b0"),p(Co(.02,.1,4),M(T,.42,.29,-.03,1,1,1,0,0,.8),"#e8d8b0"),p(Sp(.022,0),M(T,.5,.235,.055,1),"#ffd23a"),
        p(Co(.07,.6,6),M(T,-.52,-.03,0,1,1,1,0,0,I/2),d),p(Co(.06,.1,4),M(T,-.85,-.03,0,1,1,.3,0,0,I/2),"#a8281e"),
        p(Bx(.04,.12,.04),M(T,.12,-.15,.05,1,1,1,0,0,.4),d),p(Bx(.04,.12,.04),M(T,-.14,-.15,.05,1,1,1,0,0,.4),d)].concat((function(){var q=[];for(var i=0;i<5;i++)q.push(p(Co(.025,.07,4),M(T,.2-i*.13,.13-i*.01,0,1,1,.3),"#a8281e"));return q;})());});
      pt(G,"fdrw",wingF(.34,.62,"#a8281e",.4,"#5a0e0a"),0,.08,.03,{k:"flap",r:4.2,ph:0,lo:-.45});},
    santa:function(G){pt(G,"fsl",function(){var r="#c8202a",gd="#e8b83a",a=[p(Bx(.36,.16,.2),M(T,0,0,0,1),r),p(Bx(.08,.24,.2),M(T,-.16,.08,0,1),r),p(Bx(.37,.025,.21),M(T,0,.08,0,1),gd),
        p(Bx(.46,.02,.02),M(T,.02,-.11,.07,1),gd),p(Bx(.46,.02,.02),M(T,.02,-.11,-.07,1),gd),p(To(.05,.012,8,I),M(T,.25,-.06,.07,1,1,1,0,0,-I/2),gd),
        p(Sp(.1,1),M(T,-.12,.16,-.03,1,1.1,1),"#8a5a2a"),p(Bx(.05,.05,.05),M(T,-.06,.13,.05,1),"#3a9a5a"),
        p(Sp(.09,1),M(T,.03,.15,0,1,1.1,1),r),p(Sp(.045,1),M(T,.06,.26,0,1),"#f4c8a8"),p(Sp(.05,1),M(T,.08,.23,0,.8,.9,1),"#ffffff"),
        p(Cy(.05,.05,.02,10),M(T,.06,.29,0,1),"#ffffff"),p(Co(.045,.11,8),M(T,.04,.35,0,1,1,1,0,0,.35),r),p(Sp(.018,0),M(T,.0,.4,0,1),"#ffffff"),
        p(Bx(.62,.006,.006),M(T,.47,.08,0,1,1,1,0,0,-.03),"#5a3a20")];
        [.6,.88,1.16].forEach(function(x,i){var b="#8a5a34";a.push(p(Sp(.08,1),M(T,x,.05,0,1.5,.8,.8),b),p(Sp(.042,1),M(T,x+.13,.13,0,1.2,1,1),b),p(Cy(.02,.025,.08,5),M(T,x+.09,.09,0,1,1,1,0,0,-.8),b),
          p(Bx(.02,.11,.02),M(T,x+.07,-.04,0,1,1,1,0,0,.5),"#5a3a20"),p(Bx(.02,.11,.02),M(T,x-.07,-.04,0,1,1,1,0,0,-.5),"#5a3a20"),
          p(Bx(.012,.08,.012),M(T,x+.11,.2,0,1,1,1,0,0,.35),"#e2d2a8"),p(Bx(.05,.012,.012),M(T,x+.1,.22,0,1),"#e2d2a8"),p(Sp(.02,0),M(T,x-.11,.07,0,1),"#ffffff"),
          p(Sp(i===2?.024:.014,1),M(T,x+.18,.12,0,1),i===2?"#ff2a2a":"#2a1a10"));});return a;});
      var h=halo("#ff3a2a");h.position.set(1.34,.12,.02);h.scale.setScalar(.12);G.add(h);
      G.userData.w.push({o:G.children[0],k:"bob",r:3,ph:0,a:.02,y0:0});},
    geese:function(G){[[.3,0,0],[.06,.1,-.04],[.06,-.1,.04],[-.18,.2,-.08],[-.18,-.2,.08]].forEach(function(q,i){bird(G,"goose",q[0]*1.4,q[1]*1.4,q[2],i*.9);});},
    gulls:function(G){[[0,0,0],[-.35,.12,-.05],[.25,-.1,.04]].forEach(function(q,i){bird(G,"gull",q[0],q[1],q[2],i*1.7);});},
    bats:function(G){[[0,0,0],[-.25,.1,-.05],[.2,-.08,.04],[-.1,-.14,.02]].forEach(function(q,i){bird(G,"bat",q[0],q[1],q[2],i*1.3);});},
    butterflies:function(G){[[0,0,0,"#ffd23a"],[-.3,.12,-.05,"#ff8ad8"],[.22,-.1,.04,"#8ac8ff"]].forEach(function(q,i){var b=bird(G,"fly",q[0],q[1],q[2],i*2.1,q[3]);G.userData.w.push({o:b,k:"bob",r:3.5+i,ph:i,a:.05,y0:q[1]});});},
    fish:function(G){[[0,0,0],[-.15,.07,-.03],[-.15,-.07,.03],[-.3,0,.0],[-.3,.13,-.03],[-.3,-.12,.02]].forEach(function(q,i){bird(G,"fish",q[0],q[1],q[2],i*.8,i%2?"#ffd23a":"#ff8a2a");});},
    turtle:function(G){pt(G,"ftt",function(){return [p(Sp(.14,1),M(T,0,0,0,1.25,.5,1),"#4a8a4a"),p(Sp(.12,1),M(T,0,-.02,0,1.2,.35,.95),"#c8b87a"),p(Sp(.05,1),M(T,.2,.0,0,1.2,1,1),"#8ac87a"),p(Sp(.01,0),M(T,.23,.02,.035,1),"#1a1a1a"),
        p(Co(.03,.06,4),M(T,-.18,-.01,0,1,1,.4,0,0,I/2),"#8ac87a")];});
      pt(G,"fttw",wingF(.06,.2,"#8ac87a",2.2),.07,-.02,.04,{k:"flap",r:2.6,ph:0,lo:.2});
      pt(G,"fttw2",wingF(.04,.12,"#8ac87a",2.4),-.1,-.02,.04,{k:"flap",r:2.6,ph:1.5,lo:.2});},
    witch:function(G){pt(G,"fwi",function(){return [p(Cy(.012,.012,.7,5),M(T,0,0,0,1,1,1,0,0,I/2),"#7a5a3a"),p(Co(.06,.18,8),M(T,-.42,0,0,1,1,1,0,0,-I/2),"#d8b45a"),
        p(Co(.09,.24,8),M(T,.02,.1,0,1),"#3a1a4a"),p(Co(.07,.2,4),M(T,-.1,.12,0,1,1,.3,0,0,1.25),"#3a1a4a"),p(Sp(.042,1),M(T,.05,.24,0,1),"#8ad06a"),p(Co(.012,.03,4),M(T,.09,.235,0,1,1,1,0,0,-I/2),"#8ad06a"),
        p(Cy(.075,.075,.01,12),M(T,.04,.27,0,1),"#1a1020"),p(Co(.042,.15,8),M(T,.02,.34,0,1,1,1,0,0,.3),"#1a1020"),p(Sp(.04,1),M(T,-.22,.05,0,1),"#1a1a1a"),p(Co(.012,.03,4),M(T,-.205,.09,0,1),"#1a1a1a"),p(Co(.012,.03,4),M(T,-.235,.09,0,1),"#1a1a1a"),p(Sp(.008,0),M(T,-.2,.06,.035,1),"#ffe23a")];});
      var h=halo("#ffe08a");h.position.set(.22,.05,.02);h.scale.setScalar(.12);G.add(h);G.userData.w.push({o:G.children[0],k:"bob",r:2.2,ph:0,a:.03,y0:0});},
    star:function(G){var m=C.fstm||(C.fstm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
      pt(G,"fst",function(){return [p(Sp(.04,1),M(T,0,0,0,1),"#fff6d8"),p(Co(.032,.7,6),M(T,-.37,0,0,1,1,.3,0,0,I/2),"#7a8ac8"),p(Co(.022,.45,6),M(T,-.24,0,0,1,1,.6,0,0,I/2),"#d8e0ff")];},0,0,0,null,m);
      var h=halo("#fff0c0");h.scale.setScalar(.22);G.add(h);G.userData.fade=[m,h.material];},
    cards:function(G){[[0,0,0,"#c8102e"],[-.25,.1,-.04,"#1a1a1a"],[.22,-.08,.04,"#c8102e"]].forEach(function(q,i){var piv=new T.Group();piv.position.set(q[0],q[1],q[2]);G.add(piv);
        var m=new T.Mesh(C["fcd"+q[3]]||(C["fcd"+q[3]]=merge(T,[p(Bx(.12,.17,.004),M(T,0,0,0,1),"#f4f1ea"),p(Bx(.13,.18,.002),M(T,0,0,-.002,1),"#7a1a2a"),p(new T.OctahedronGeometry(.03,0),M(T,0,0,.004,1,1.3,.2),q[3])])),bas());piv.add(m);
        G.userData.w.push({o:m,k:"tumble",r:1.6+i*.5,ph:i*2});});},
    airship:function(G){pt(G,"fas",function(){return [p(Sp(.2,1),M(T,0,.1,0,2,.85,.85),"#a8783a"),p(To(.17,.012,14),M(T,0,.1,0,1,1,1,I/2,0,0),"#5a3a1c"),p(To(.17,.012,14),M(T,.2,.1,0,.9,.9,.9,I/2,0,0),"#5a3a1c"),
        p(Bx(.22,.07,.08),M(T,.02,-.13,0,1),"#5a3a20"),p(Bx(.005,.1,.005),M(T,-.06,-.05,0,1),"#3a2a1a"),p(Bx(.005,.1,.005),M(T,.1,-.05,0,1),"#3a2a1a"),
        p(Co(.08,.14,3),M(T,-.42,.16,0,1,1,.15,0,0,I/2),"#c8963c"),p(Co(.08,.14,3),M(T,-.42,.05,0,1,1,.15,0,0,I/2),"#c8963c"),p(Cy(.012,.012,.05,6),M(T,-.12,-.13,0,1,1,1,0,0,I/2),"#3a2a1a")];});
      pt(G,"fasp",function(){return [p(Bx(.012,.12,.02),M(T,0,0,0,1),"#d8b47a"),p(Bx(.012,.02,.12),M(T,0,0,0,1),"#d8b47a")];},-.15,-.13,0,{k:"spinx",r:9,ph:0});
      var h=halo("#ffd27a");h.position.set(.02,-.13,.05);h.scale.setScalar(.1);G.add(h);},
    parrot:function(G){pt(G,"fpr",function(){return [p(Sp(.06,1),M(T,0,0,0,1.7,.8,.75),"#e2302a"),p(Sp(.04,1),M(T,.1,.035,0,1),"#e2302a"),p(Co(.016,.035,4),M(T,.145,.02,0,1,1,1,0,0,-I/2-.4),"#f4efe2"),
        p(Sp(.008,0),M(T,.11,.05,.03,1),"#1a1a1a"),p(Bx(.18,.025,.012),M(T,-.17,-.02,0,1,1,1,0,0,.15),"#2a5ad8"),p(Bx(.14,.02,.01),M(T,-.16,-.04,.004,1,1,1,0,0,.25),"#ffd23a")];});
      pt(G,"fprw",wingF(.08,.18,"#2a5ad8",.35,"#ffd23a"),0,.02,.01,{k:"flap",r:9,ph:0});},
    kite:function(G){pt(G,"fki",function(){var q=[p(new T.OctahedronGeometry(.15,0),M(T,0,0,0,1,1.3,.05),"#e23a3a"),p(new T.OctahedronGeometry(.08,0),M(T,0,.06,.006,1,1.3,.05),"#ffd23a"),
        p(Bx(.004,.4,.004),M(T,0,0,0,1),"#3a3a3a"),p(Bx(.3,.004,.004),M(T,0,.04,0,1),"#3a3a3a")];for(var i=0;i<4;i++)q.push(p(Bx(.04,.02,.004),M(T,.015*Math.sin(i),-.25-i*.08,0,1,1,1,0,0,i%2?.5:-.5),i%2?"#2a6ad8":"#ffd23a"));
        q.push(p(Bx(.004,.7,.004),M(T,.18,-.32,0,1,1,1,0,0,.5),"#cccccc"));return q;});G.userData.w.push({o:G.children[0],k:"sway",r:1.4,ph:0,a:.25});},
    para:function(G){pt(G,"fpg",function(){return [p(To(.35,.05,14,I),M(T,0,.42,0,1,.55,1),"#ff5a3a"),p(To(.35,.052,14,I*.34),M(T,0,.42,0,1,.55,1,0,0,I*.33),"#ffd23a"),
        p(Bx(.004,.38,.004),M(T,-.19,.2,0,1,1,1,0,0,-.42),"#ffffff"),p(Bx(.004,.38,.004),M(T,.19,.2,0,1,1,1,0,0,.42),"#ffffff"),p(Bx(.004,.36,.004),M(T,0,.2,0,1),"#ffffff"),
        p(Sp(.05,1),M(T,0,.0,0,1,1.2,1),"#2a5aa8"),p(Sp(.03,1),M(T,.01,.08,0,1),"#f4c8a8"),p(Bx(.02,.08,.02),M(T,.02,-.07,0,1,1,1,0,0,.3),"#2a2a3a")];});
      G.userData.w.push({o:G.children[0],k:"sway",r:.9,ph:0,a:.12});}
  };
  make.fly=function(type){var G=new T.Group();G.userData.w=[];if(FL[type])FL[type](G);return noRay(G);};
  return make;
}

/* ───────── 떠다니는 효과(모두 그래픽 카드에서 움직임: 매 장 할 일은 시각 하나 넘기기) ───────── */
function makeFx(T,th,n){
  var f=th.fx,P=new Float32Array(n*3),A=new Float32Array(n*4),Cc=new Float32Array(n*3),r=rng(5),i,cs=f.col.map(function(s){return col(T,s);});
  for(i=0;i<n;i++){P[i*3]=r()*2-1;P[i*3+1]=r();P[i*3+2]=r()*2-1;A[i*4]=r();A[i*4+1]=.6+r()*.8;A[i*4+2]=r()*6.28;A[i*4+3]=.7+r()*.6;var c=cs[i%cs.length];Cc[i*3]=c.r;Cc[i*3+1]=c.g;Cc[i*3+2]=c.b;}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("aR",new T.BufferAttribute(A,4));g.setAttribute("aC",new T.BufferAttribute(Cc,3));
  g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);
  var U={uT:{value:0},uC:{value:new T.Vector3()},uR:{value:10},uH:{value:10},uY:{value:0},uSz:{value:.1},uPx:{value:500},uFall:{value:f.fall},uSp:{value:f.sp},uW:{value:f.wind||0},uG:{value:0},uKind:{value:{petal:0,snow:1,mote:2,bubble:3}[f.kind]}};
  var add=f.kind==="mote";
  var m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,fog:false,
    vertexShader:"attribute vec4 aR;attribute vec3 aC;uniform float uT,uR,uH,uY,uSz,uPx,uFall,uSp,uW,uG;uniform vec3 uC;varying vec3 vC;varying float vA,vRot;"+
      "void main(){float sp=uSp*aR.y;float y=fract(position.y-uFall*uT*sp*.08+aR.x);float px=fract(position.x*.5+.5+uW*uT*sp*.035+uG*sp*.09)*2.-1.;vec3 p=uC+vec3(px*uR,uY+y*uH,position.z*uR);"+
      "p.x+=sin(uT*.7*aR.y+aR.z)*uR*.05;p.z+=cos(uT*.53*aR.y+aR.z*1.3)*uR*.04;"+
      "vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;"+
      "vec2 nd=gl_Position.xy/max(gl_Position.w,1e-3);float mid=1.-smoothstep(.15,.75,length(nd*vec2(.9,1.1)));"+
      "vA=smoothstep(0.,.08,y)*smoothstep(1.,.85,y)*(1.-mid*.6)*(uW>0.||uG>0.?smoothstep(1.,.9,abs(px)):1.);vC=aC;vRot=uT*(aR.y-.9)*1.6+aR.z;"+
      "gl_PointSize=clamp(uSz*aR.w*uPx/max(-mv.z,.01),1.,64.);}",
    fragmentShader:"uniform float uKind,uT;varying vec3 vC;varying float vA,vRot;"+
      "void main(){vec2 q=gl_PointCoord*2.-1.;float a;"+
      "if(uKind<.5){float c=cos(vRot),s=sin(vRot);q=mat2(c,-s,s,c)*q;q.x*=1.+.35*abs(sin(vRot*.7));float e=length(q*vec2(1.,1.55));a=1.-smoothstep(.72,.95,e);a*=1.-smoothstep(.0,.25,.25-abs(q.x+.85))*step(abs(q.y),.18);gl_FragColor=vec4(vC*(.88+.12*q.y),a*vA*.92);}"+
      "else if(uKind<1.5){float d=length(q);a=1.-smoothstep(.35,1.,d);gl_FragColor=vec4(vC,a*vA*.9);}"+
      "else if(uKind<2.5){float d=length(q);a=pow(max(1.-d,0.),2.2);gl_FragColor=vec4(vC*a*1.4,a*vA);}"+
      "else{float d=length(q);a=smoothstep(.6,.8,d)*(1.-smoothstep(.86,1.,d))*.8+(1.-smoothstep(0.,.22,length(q-vec2(-.32,.34))))*.7+(1.-smoothstep(.0,.9,d))*.08;gl_FragColor=vec4(vC,a*vA*.85);}"+
      "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});
  var o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=50;o.name="g3thFx";o.raycast=function(){};o.userData.U=U;return o;
}

/* ───────── 장면 읽기: 바닥 찾기와 판(게임 물건)이 화면에서 차지하는 칸 ───────── */
var V3,V3b,BX,BX2;
function flatUp(T,o){
  if(!o.isMesh||!o.geometry||!o.visible)return null;
  var g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();BX.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
  var dx=BX.max.x-BX.min.x,dy=BX.max.y-BX.min.y,dz=BX.max.z-BX.min.z;
  if(dy>Math.max(dx,dz)*.02||dx<1e-3||dz<1e-3)return null;
  var nw=V3b.set(0,0,0);var e=o.matrixWorld.elements;nw.set(e[4],e[5],e[6]);  /* 로컬 y 축 */
  var pg=g.type==="PlaneGeometry"||g.type==="CircleGeometry"||g.type==="ShapeGeometry";
  if(pg){nw.set(e[8],e[9],e[10]);}   /* 평면은 로컬 z 가 앞 */
  if(nw.normalize().y<.9)return null;
  return {o:o,area:dx*dz,y:BX.max.y,size:Math.max(dx,dz),cx:(BX.min.x+BX.max.x)/2,cz:(BX.min.z+BX.max.z)/2};
}
function screenRect(T,cam,box,out){
  var xs=[box.min.x,box.max.x],ys=[box.min.y,box.max.y],zs=[box.min.z,box.max.z],x0=1,y0=1,x1=-1,y1=-1,ok=0,i,j,k;
  for(i=0;i<2;i++)for(j=0;j<2;j++)for(k=0;k<2;k++){V3.set(xs[i],ys[j],zs[k]).project(cam);if(V3.z>1||V3.z<-1)continue;ok++;x0=Math.min(x0,V3.x);x1=Math.max(x1,V3.x);y0=Math.min(y0,V3.y);y1=Math.max(y1,V3.y);}
  if(!ok)return null;out=out||{};out.x0=Math.max(-1,x0);out.x1=Math.min(1,x1);out.y0=Math.max(-1,y0);out.y1=Math.min(1,y1);
  if(out.x1<=out.x0||out.y1<=out.y0)return null;out.a=(out.x1-out.x0)*(out.y1-out.y0)/4;return out;
}
function analyse(T,sc,cam,ren){
  var D=S.main.D,floors=[],items=[],sw=ren.domElement.clientWidth||innerWidth,sh=ren.domElement.clientHeight||innerHeight;
  sc.updateMatrixWorld();cam.updateMatrixWorld();
  function inD(o){for(;o;o=o.parent)if(o===D)return true;return false;}   /* 테마 층 안의 것(우리 바닥 등)은 판 찾기에서 뺌 */
  sc.traverse(function(o){if(!o.visible||inD(o))return;var f=flatUp(T,o);if(f)floors.push(f);});
  floors.sort(function(a,b){return b.area-a.area;});
  var floor=floors[0]||null;
  /* 판 영역: 장면 맨 위 자식마다 상자를 화면에 비춰 합침(바닥·하늘·빛·우리 묶음, 화면을 거의 다 덮는 배경은 뺌) */
  var R={x0:1,y0:1,x1:-1,y1:-1},n=0,minY=1e9,cb=new T.Box3(),r={};
  sc.children.forEach(function(c){
    if(c===D||c.isLight||c.isCamera||!c.visible||(floor&&c===floor.o))return;
    BX2.setFromObject(c);if(BX2.isEmpty())return;
    var sr=screenRect(T,cam,BX2,r);if(!sr)return;
    var flat=flatUp(T,c);if(flat&&floor&&flat.area>floor.area*.5)return;
    if(sr.a>.9&&!PF.back)return;
    R.x0=Math.min(R.x0,sr.x0);R.x1=Math.max(R.x1,sr.x1);R.y0=Math.min(R.y0,sr.y0);R.y1=Math.max(R.y1,sr.y1);n++;
    cb.union(BX2);minY=Math.min(minY,BX2.min.y);
  });
  if(PF.back){R={x0:-.62,x1:.62,y0:-.9,y1:.9};}
  /* 피해야 할 HTML(카드 판 등) */
  var avoid=[];if(PF.avoid){try{document.querySelectorAll(PF.avoid).forEach(function(el){var b=el.getBoundingClientRect(),cr=ren.domElement.getBoundingClientRect();if(b.width<20||b.height<20)return;
    avoid.push({x0:(b.left-cr.left)/sw*2-1,x1:(b.right-cr.left)/sw*2-1,y1:1-(b.top-cr.top)/sh*2,y0:1-(b.bottom-cr.top)/sh*2});});}catch(e){}}
  /* 판 가운데: 화면 가운데에서 바닥 높이로 쏜 빛이 닿는 곳 */
  var gy=floor?floor.y:(isFinite(minY)?minY:0);
  if(PF.back&&floor)gy=floor.y;
  var tgt=rayY(T,cam,0,(R.y0+R.y1)/2||0,gy)||rayY(T,cam,0,-.3,gy)||new T.Vector3(0,gy,0);
  var cs=cb.isEmpty()?null:cb.getSize(new T.Vector3());
  var rad=cs?Math.max(cs.x,cs.z)/2:cam.position.distanceTo(tgt)*.4;
  if(!isFinite(rad)||rad<=0)rad=5;
  return {floor:floor,R:R,avoid:avoid,gy:gy,tgt:tgt,rad:Math.min(rad,cam.position.distanceTo(tgt)*1.2),dist:cam.position.distanceTo(tgt),aspect:sw/sh};
}
var RC;
function rayY(T,cam,nx,ny,y){
  RC=RC||new T.Raycaster();RC.setFromCamera({x:nx,y:ny},cam);var d=RC.ray.direction,o=RC.ray.origin;
  if(Math.abs(d.y)<1e-4)return null;var t=(y-o.y)/d.y;if(t<=0)return null;return o.clone().addScaledVector(d,t);
}
function inR(x,y,R,m){return x>R.x0-m&&x<R.x1+m&&y>R.y0-m&&y<R.y1+m;}

/* ───────── 붙이기 / 다시 배치 / 매 장 ───────── */
function attach(ren,sc,cam){
  var T=S.T,th=THEMES[S.key];if(!th)return;
  var D=new T.Group();D.name="g3theme";D.userData.key=S.key;noRay(D);
  S.main={ren:ren,scene:sc,cam:cam,D:D,th:th,props:[],ground:null,sky:null,fx:null,hemi:null,info:null};
  if(PF.sky!==false){S.main.sky=makeSky(T,th);D.add(S.main.sky);}
  var h=new T.HemisphereLight(col(T,th.hemi[0]),col(T,th.hemi[1]),th.hemi[2]);D.add(h);S.main.hemi=h;
  var nfx=Math.round(th.fx.n*(PF.fx||1)*(MOB?.6:1)*(GPU.soft?.45:1));
  S.main.fx=makeFx(T,th,nfx);D.add(S.main.fx);
  sc.add(D);
  layout(true);D.updateMatrixWorld(true);
}
function detach(){
  if(!S.main)return;var D=S.main.D;if(D.parent)D.parent.remove(D);
  D.traverse(function(o){if(o.geometry&&!o.userData.shared&&o.name!=="g3thGround")o.geometry.dispose();if(o.material&&o.material.map&&o.name==="g3thGround")o.material.map.dispose();});
  S.main=null;
}
function layout(force){
  var m=S.main;if(!m)return;var T=S.T,cam=m.cam,ren=m.ren,D=m.D;
  var a=analyse(T,m.scene,cam,ren);m.info=a;
  /* 바닥 */
  if(m.ground){D.remove(m.ground);m.ground=null;}
  if(PF.ground!==false&&!PF.back){
    var geo,mat=new T.Matrix4();
    if(a.floor&&a.floor.size>a.rad*2.2){geo=a.floor.o.geometry;mat.copy(a.floor.o.matrixWorld);m.floorObj=a.floor.o;}
    else{geo=S.cache.disc||(S.cache.disc=new T.CircleGeometry(1,64));var s=Math.max(a.rad*30,a.dist*8);mat.compose(new T.Vector3(a.tgt.x,a.gy+.0015*a.rad,a.tgt.z),new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)),new T.Vector3(s,s,1));m.floorObj=null;}
    var g=S.cache["gr"+S.key];
    if(!g){g=makeGround(T,m.th,S.key,geo);S.cache["gr"+S.key]=g;}
    else if(g.geometry!==geo){g=new T.Mesh(geo,g.material);g.matrixAutoUpdate=false;g.receiveShadow=true;g.name="g3thGround";g.userData.U=S.cache["gr"+S.key].userData.U;}
    g.matrix.copy(mat);g.matrixWorldNeedsUpdate=true;
    /* 무늬 크기: 판 반지름의 약 1.1 배 = 한 칸. 평면 도형의 uv(0~1) 기준 */
    var sz=a.floor&&m.floorObj?a.floor.size:Math.max(a.rad*30,a.dist*8)*2,rep=Math.max(1,sz/(a.rad*1.1));
    g.material.map.repeat.set(rep,rep);if(g.material.emissiveMap)g.material.emissiveMap.repeat.set(rep,rep);
    var U=g.userData.U;U.uC.value.set(a.tgt.x,a.tgt.z);U.uR0.value=Math.max(a.rad*1.6,a.dist*.9);U.uR1.value=Math.max(a.rad*7,a.dist*3.2);
    D.add(g);m.ground=g;
  }
  /* 효과가 날리는 자리 */
  var fx=m.fx;if(fx){var U2=fx.userData.U;U2.uC.value.copy(a.tgt);U2.uR.value=Math.max(a.rad*1.5,a.dist*.75);U2.uY.value=a.gy;U2.uH.value=Math.max(a.dist*1.05,a.rad*1.5);
    U2.uSz.value=a.dist*({snow:.0105,petal:.016,mote:.012,bubble:.014}[m.th.fx.kind]||.012)*(m.th.fx.sz||1);
    var hpx=ren.domElement.clientHeight||innerHeight;U2.uPx.value=hpx*Math.min(devicePixelRatio||1,2)/(2*Math.tan(cam.fov*Math.PI/360));}
  /* 소품 */
  m.props.forEach(function(p){D.remove(p);});m.props=[];
  if(PF.props!==false)placeProps(a);
  m.band=flyBand(a);
  m.sig=sig(cam,ren);m.nChild=m.scene.children.length;m.sigAt=0;m.base={w:ren.domElement.width,h:ren.domElement.height};
}
/* 지금 화면: 첫 화면·대기실 / 놀이 판(#play) / 꾸미기(#look). 소품과 바닥 자리는 이것이나 창 크기가 바뀔 때만 새로 잡음 */
var EP,EL;
function viewKey(){EP=EP||document.getElementById("play");EL=EL||document.getElementById("look");return (EP&&!EP.hidden?"p":"")+(EL&&!EL.hidden?"l":"");}
/* 놀이 중에 카메라가 움직였거나(따라가기·돌려 보기·단추 줄 높이에 맞춘 확대) 게임 물건 수가 바뀐 경우: 놓아 둔 소품·바닥은 그대로 두고,
   판 앞을 가리게 된 소품만 스르르 숨기고, 보이는 소품이 하나도 없는 새 쪽을 볼 때만 그쪽에 더 놓음(이미 놓은 것은 안 옮김) */
function settle(){
  var m=S.main;if(!m)return;var T=S.T,cam=m.cam,e=m.ren.domElement,B=m.base;
  if(!B||B.w!==e.width||Math.abs(e.height-B.h)>B.h*.25||(m.floorObj&&!m.floorObj.parent)){layout();return;}   /* 휴대폰 주소창이 접히는 정도의 높이 변화는 그대로 */
  var a=analyse(T,m.scene,cam,m.ren);m.info=a;m.sig=sig(cam,m.ren);m.nChild=m.scene.children.length;
  if(!PF.back&&PF.props!==false){
    var seen=0;
    m.props.forEach(function(o){
      var u=o.userData,h=u.h,w=h*.45,p=o.position,q=screenRect(T,cam,new T.Box3(new T.Vector3(p.x-w,p.y,p.z-w),new T.Vector3(p.x+w,p.y+h,p.z+w)),{}),R=a.R,g=.08;
      var cover=!!q&&p.distanceTo(cam.position)<a.dist*1.02&&q.x0<R.x1-g&&q.x1>R.x0+g&&q.y0<R.y1-g&&q.y1>R.y0+g;
      u.show=cover?0:1;if(q&&!cover)seen++;
    });
    if(!seen&&m.props.length<16)placeProps(a,true);
  }
  /* 바닥이 멀어지며 녹는 가운데와 효과가 날리는 자리는, 카메라가 아주 다른 곳으로 갔을 때만 따라감 */
  if(m.ground){var U=m.ground.userData.U;if(Math.hypot(a.tgt.x-U.uC.value.x,a.tgt.z-U.uC.value.y)>U.uR0.value*.6)U.uC.value.set(a.tgt.x,a.tgt.z);}
  if(m.fx){var F=m.fx.userData.U;if(F.uC.value.distanceTo(a.tgt)>F.uR.value*.5)F.uC.value.copy(a.tgt);}
  m.band=flyBand(a);
}
/* 탁자 게임이 스스로 놓은 물건(글자 블록·연필·카드 등)이 화면에서 차지하는 칸: 소품이 그 속에 파묻히지 않게 피함. 바닥·종이처럼 납작한 것과 아주 큰 것은 뺌 */
function ownItems(){
  var m=S.main,T=S.T,out=[];
  m.scene.children.forEach(function(c){
    if(c===m.D||c.isLight||c.isCamera||!c.visible)return;
    BX2.setFromObject(c);if(BX2.isEmpty()||BX2.max.y-BX2.min.y<m.info.dist*.006)return;
    var q=screenRect(T,m.cam,BX2,{});if(q&&q.a<.12)out.push(q);
  });
  return out;
}
function placeProps(a,add){
  var m=S.main,T=S.T,cam=m.cam,mk=propMaker(T,S.key),list=[],th=m.th;
  var H=2*a.dist*Math.tan(cam.fov*Math.PI/360)*(PF.back?.085:.13);   /* 소품 키: 화면 높이의 약 13%(판 거리 기준) */
  if(PF.back)H*=1;
  var maxN=PF.back?(MOB?2:4):(MOB?5:8),r=rng(97),own=PF.back?ownItems():[],cand=[],cols=16,rows=11,i,j,mg=.04;
  /* 소품이 화면에서 차지할 칸(k 배 크기)이 게임 물건 칸과 겹치는지 */
  function hitOwn(p,k){
    var h=H*k*.85,w=H*k*.42,bx=new T.Box3(new T.Vector3(p.x-w,p.y,p.z-w),new T.Vector3(p.x+w,p.y+h,p.z+w)),q=screenRect(T,cam,bx,{});
    return !!q&&own.some(function(v){return q.x0<v.x1&&q.x1>v.x0&&q.y0<v.y1&&q.y1>v.y0;});
  }
  for(i=0;i<cols;i++)for(j=0;j<rows;j++){
    var nx=-.95+1.9*(i+.5)/cols+(r()-.5)*.08,ny=-.92+1.84*(j+.5)/rows+(r()-.5)*.08;
    if(inR(nx,ny,a.R,mg))continue;
    var bad=false;a.avoid.forEach(function(v){if(inR(nx,ny,v,.03))bad=true;});if(bad)continue;
    var p=rayY(T,cam,nx,ny,a.gy);if(!p)continue;var d=p.distanceTo(cam.position);if(d>a.dist*3.2||d<a.dist*.25)continue;
    if(nx>a.R.x0-.2&&nx<a.R.x1+.2&&d<a.dist*1.02)continue;   /* 판 바로 앞(카메라 쪽)에는 두지 않음: 키 큰 소품이 판을 가림 */
    /* 꼭대기와 양옆도 판·HTML 칸 밖이어야 함 */
    var top=V3.copy(p).addScaledVector(cam.up.clone().set(0,1,0),H*1.05).project(cam);if(inR(top.x,top.y,a.R,mg*.5)||Math.abs(top.x)>.98||top.y>.95){continue;}
    a.avoid.forEach(function(v){if(inR(top.x,top.y,v,.02))bad=true;});if(bad)continue;
    var side=V3.copy(p).addScaledVector(cam.matrixWorld.elements?new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0):new T.Vector3(1,0,0),H*.4).project(cam);if(inR(side.x,side.y,a.R,mg*.5))continue;
    var side2=V3.copy(p).addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),-H*.4).project(cam);if(inR(side2.x,side2.y,a.R,mg*.5))continue;
    if(own.length&&hitOwn(p,1))continue;
    var dr=Math.min(Math.abs(nx-Math.max(a.R.x0,Math.min(a.R.x1,nx))),1)+Math.min(Math.abs(ny-Math.max(a.R.y0,Math.min(a.R.y1,ny))),1);
    cand.push({p:p,nx:nx,ny:ny,s:r()*.6+(1-Math.min(dr,1))*.8});
  }
  if(add){maxN=Math.min(maxN,4);cand=cand.filter(function(c){return !m.props.some(function(o){return o.position.distanceTo(c.p)<H*1.5;});});}
  cand.sort(function(x,y){return y.s-x.s;});
  var picked=[],sg=add?[]:(th.sig||[]),LS=1.45,cx=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),up=new T.Vector3(0,1,0);
  /* 테마 대표 요소(화산·오두막·범선 등) 하나는 조금 크게, 판에서 먼 쪽(배경처럼)에 둠: 꼭대기·양옆이 판에 걸리지 않는 자리만 */
  if(sg.length){var best=null,bd=-1;cand.forEach(function(c){var d=c.p.distanceTo(cam.position);if(d>a.dist*2.6)return;var HL=H*LS;if(own.length&&hitOwn(c.p,LS))return;
      var tp=V3.copy(c.p).addScaledVector(up,HL*1.1).project(cam);if(inR(tp.x,tp.y,a.R,mg*.5)||Math.abs(tp.x)>.97||tp.y>.94)return;
      for(var sd=-1;sd<=1;sd+=2){var q=V3.copy(c.p).addScaledVector(cx,HL*.55*sd).addScaledVector(up,HL*.5).project(cam);if(inR(q.x,q.y,a.R,mg*.5)||Math.abs(q.x)>.99)return;}
      var bad=false;a.avoid.forEach(function(v){if(inR(tp.x,tp.y,v,.02))bad=true;});if(bad)return;
      if(d>bd){bd=d;best=c;}});
    if(best){best.land=1;picked.push(best);}}
  cand.forEach(function(c){if(picked.length>=maxN||c.land)return;for(var k=0;k<picked.length;k++){var q=picked[k];if(Math.hypot((c.nx-q.nx)*a.aspect,c.ny-q.ny)<(PF.back?.5:.34)*(q.land?1.25:1))return;}picked.push(c);});
  var bag=[];th.props.forEach(function(t){for(var w=0;w<t[1];w++)bag.push(t[0]);});sg.slice(1).forEach(function(t){bag.push(t);});
  picked.forEach(function(c,ix){
    var type=bag[Math.floor(r()*bag.length)],big=false;if(ix===0)type=bag[0];
    if(sg.length&&ix<sg.length){type=sg[ix];big=!!c.land&&ix===0;}
    var o=mk(type),s=H*(big?LS:(.8+r()*.45));o.position.copy(c.p);o.userData.ph=r()*6.28;o.userData.s=s;o.userData.h=s;o.userData.show=1;o.userData.k=RM?1:.02;o.scale.setScalar(s*o.userData.k);   /* 나타나고 숨을 때 스르르 커지고 작아짐 */
    o.rotation.y=sg.indexOf(type)>=0?Math.atan2(cam.position.x-c.p.x,cam.position.z-c.p.z)+(r()-.5)*.5:r()*6.28;   /* 대표 요소는 앞모습이 보이게 */
    m.D.add(o);m.props.push(o);
  });
}

/* ───────── 하늘을 지나가는 것: 판을 피한 띠(위 → 아래)를 찾아 가끔 한 번 가로지름 ───────── */
var FLY={dragon:{d:9,p:20,h:.11},santa:{d:10,p:22,h:.09},geese:{d:12,p:22,h:.12},witch:{d:9,p:16,h:.11},bats:{d:8,p:16,h:.17},gulls:{d:10,p:16,h:.16},
  para:{d:16,p:26,h:.11},fish:{d:12,p:16,h:.15},turtle:{d:14,p:16,h:.13},star:{d:1.4,p:8,h:.08,dy:-.35},cards:{d:6,p:12,h:.15},butterflies:{d:14,p:18,h:.2},
  airship:{d:16,p:24,h:.1},parrot:{d:7,p:15,h:.17},kite:{d:18,p:26,h:.12}};
function flyBand(a){
  /* 위(또는 아래) 띠가 넉넉하면 가로로, 아니면 판 위쪽 모서리 바깥을 비스듬히(x+y=c 선은 판 칸과 겹치지 않음).
     하늘을 나는 것이니, 지나가는 길이 판보다 가까운 바닥(카메라 앞 바닥·탁자 펠트) 위면 쓰지 않음: 판 앞을 가로지르거나 바닥에 붙어 날개만 보임 */
  if(PF.back)return null;   /* 카드 놀이 탁자(스파이더·프리셀·지뢰찾기·퀴즈쇼): 내려다본 펠트뿐이라 하늘이 없고, 모서리는 위 단추 줄이라 날개만 잘려 보임 */
  var R=a.R,av=a.avoid,cam=S.main.cam,T=S.T;
  function air(x0,y0,x1,y1){for(var i=0;i<=8;i++){var x=x0+(x1-x0)*i/8,y=y0+(y1-y0)*i/8;if(Math.abs(x)>1||Math.abs(y)>1)continue;
    var p=rayY(T,cam,x,y,a.gy);if(p&&p.distanceTo(cam.position)<a.dist*1.1)return false;}return true;}
  function clear(y0,y1){for(var i=0;i<av.length;i++){var v=av[i];if(v.y1>y0&&v.y0<y1&&v.x1-v.x0>.8)return false;}return true;}
  var tall=a.aspect<1;   /* 휴대폰 세로: 판 아래 빈 띠가 주 무대 */
  /* 띠가 아주 두꺼우면 판 칸을 잘못 읽었을 수 있으니 화면 가장자리 쪽 0.3 만 씀 */
  /* 위·아래 HTML 단추 줄(점수판·나가기·채팅 단추 등) 밑으로 지나가면 날개만 삐져나와 보이니 그 줄 안쪽까지만 */
  var eT=hudEdge(1),eB=hudEdge(-1),hT=eT>.97?.92:Math.min(.92,eT-.12),hB=eB<-.97?-.72:Math.max(-.72,eB+.12);
  var y0=Math.max(R.y1+.06,.62);
  if(hT-y0>=.14&&clear(y0,hT)&&air(-1,y0,1,y0))return {t:"h",y0:y0,y1:hT};
  var y1=Math.min(R.y0-.05,-.42);
  if(y1-hB>=(tall?.08:.14)&&clear(hB,y1)&&air(-1,hB,1,hB)&&air(-1,y1,1,y1))return {t:"h",y0:hB,y1:y1};
  var cR=R.x1+R.y1+.2,cL=-R.x0+R.y1+.2,ok=[];
  /* 모서리가 좁으면(c 가 2 에 가까우면) 몸통은 화면 밖이고 날개 끝만 위 단추 줄 밑으로 스쳐 버그처럼 보임: 몸이 다 들어오는 넓은 모서리만 */
  if(hT<.8)return null;   /* 위 단추 줄이 두꺼우면 모서리도 그 밑 */
  if(cR<1.5&&air(cR-1.15,1.15,1.15,cR-1.15))ok.push({t:"d",c:cR,s:1});if(cL<1.5&&air(-(cL-1.15),1.15,-1.15,cL-1.15))ok.push({t:"d",c:cL,s:-1});
  return ok.length?{t:"d",list:ok,y0:0,y1:0}:null;
}
/* 화면 위(sg=1)·아래(sg=-1) 가장자리에서 안쪽으로 내려오며 HTML(단추·점수판처럼 배경이 있는 것)이 가로로 30% 넘게 덮는 마지막 줄(-1~1 좌표) */
function hudEdge(sg){
  var m=S.main,cv=m&&m.ren.domElement;if(!cv||!document.elementFromPoint)return sg;var r=cv.getBoundingClientRect();if(!r.width||!r.height)return sg;
  function cov(nx,ny){var el=document.elementFromPoint(r.left+(nx+1)/2*r.width,r.top+(1-ny)/2*r.height);
    for(var k=0;el&&k<6&&el!==document.body&&el!==document.documentElement;k++,el=el.parentElement){if(el.tagName==="CANVAS")return false;
      var b=el.getBoundingClientRect();if(b.height>r.height*.4||(sg>0?b.top>r.top+r.height*.16:b.bottom<r.bottom-r.height*.16))continue;   /* 가장자리에 붙은 줄만(가운데 대기실 창은 아님) */
      if(/^(BUTTON|INPUT|SELECT|A)$/.test(el.tagName))return true;var cs=getComputedStyle(el),bg=cs.backgroundColor,mt=bg&&bg.match(/rgba?\(([^)]+)\)/);
      if(mt){var q=mt[1].split(",");if(q.length<4||+q[3]>.25)return true;}if(cs.backgroundImage&&cs.backgroundImage!=="none")return true;}
    return false;}
  var last=sg;for(var y=.98;y>=.4;y-=.04){var n=0;for(var x=-.95;x<=.96;x+=.1)if(cov(x,y*sg))n++;if(n>=6)last=(y-.04)*sg;else if(y<.9)break;}
  return last;
}
function flyStart(now,force){
  var m=S.main,th=m&&m.th;if(PF.fly===false||!m||!th.fly||!th.fly.length)return;
  if(m.info&&!force)m.band=flyBand(m.info);if(!m.band)return;   /* 대기실 → 판처럼 화면 단추 줄이 바뀌었을 수 있으니 날 때마다 다시 봄 */
  var T=S.T,k=(typeof force==="string"&&FLY[force])?force:th.fly[(m.flyN||0)%th.fly.length],F=FLY[k]||{d:10,p:20,h:.08};m.flyN=(m.flyN||0)+1;
  if(m.flyer){m.D.remove(m.flyer.o);m.flyer=null;}
  var o=propMaker(T,S.key).fly(k);m.D.add(o);
  var B=m.band,dir=m.flyN%2?1:-1,P;
  if(B.t==="h"){var y=B.y0+(B.y1-B.y0)*(.35+Math.random()*.3),dy=(F.dy||0)*(B.y1-B.y0);P={x0:-1.18*dir,y0:y-dy,x1:1.18*dir,y1:y+dy,wb:(B.y1-B.y0)*.12,bh:B.y1-B.y0};if(B.y1-B.y0<.25)P.y0=P.y1=(B.y0+B.y1)/2;}
  else{var d=B.list[m.flyN%B.list.length],c=d.c+Math.random()*.1,a1=c-1.15;   /* 모서리 쪽 대각선: 위 가장자리에서 옆 가장자리로(또는 반대로) */
    P=dir>0?{x0:d.s*a1,y0:1.15,x1:d.s*1.15,y1:a1}:{x0:d.s*1.15,y0:a1,x1:d.s*a1,y1:1.15};P.wb=.03;}
  m.flyer={o:o,k:k,F:F,t0:now,P:P};
}
var QZ,EZ;
function flyUpdate(now,t){
  var m=S.main;if(PF.fly===false||!m||!m.th.fly||RM)return;
  if(!m.flyer){if(now>=(m.flyNext||(m.flyNext=now+2500))){m.flyNext=now+12000;flyStart(now);}return;}
  var f=m.flyer,F=f.F,pr=f.pin?.5:(now-f.t0)/(F.d*1000);
  if(pr>1||!m.band){m.D.remove(f.o);m.flyer=null;m.flyNext=now+(F.p-F.d)*1000*(.8+Math.random()*.4);return;}
  var T=S.T,cam=m.cam,a=m.info,P=f.P,vx=(P.x1-P.x0)*a.aspect,vy=P.y1-P.y0,vl=Math.hypot(vx,vy)||1;
  var wob=Math.sin(pr*Math.PI*2)*P.wb,nx=P.x0+(P.x1-P.x0)*pr-vy/vl*wob/a.aspect,ny=P.y0+(P.y1-P.y0)*pr+vx/vl*wob;if(f.pin){nx=f.pin[0];ny=f.pin[1];}
  RC=RC||new T.Raycaster();RC.setFromCamera({x:nx,y:ny},cam);var d=RC.ray.direction,org=RC.ray.origin,L=a.dist*1.05;
  if(d.y<-1e-4){var tg=(a.gy-org.y)/d.y;if(tg>0)L=Math.min(L,tg*.8);}
  f.o.visible=!!f.pin||L>a.dist*.85;   /* 판보다 가까운 바닥 위로 들어오면(카메라가 움직인 사이) 그 동안은 숨김 */
  f.o.position.copy(org).addScaledVector(d,L);
  var mir=vx<0,phi=mir?Math.atan2(-vy,-vx):Math.atan2(vy,vx);if(F.dy&&P.wb>.05)phi*=.5;   /* 나는 쪽을 바라보게(화면 안에서 기울임) */
  QZ=QZ||new T.Quaternion();EZ=EZ||new T.Vector3(0,0,1);QZ.setFromAxisAngle(EZ,phi);f.o.quaternion.copy(cam.quaternion).multiply(QZ);
  var hh=P.bh?Math.min(F.h,P.bh*.6):F.h,s=2*L*Math.tan(cam.fov*Math.PI/360)*hh*1.6;   /* 띠가 좁으면 그만큼 작게 */f.o.scale.set(mir?-s:s,s,s);
  var w=f.o.userData.w;for(var i=0;i<w.length;i++){var q=w[i],x=t*q.r+(q.ph||0);
    if(q.k==="flap"){var lo=q.lo==null?-.35:q.lo;q.o.scale.y=lo+(1-lo)*(.5+.5*Math.sin(x));}
    else if(q.k==="bob")q.o.position.y=(q.y0||0)+Math.sin(x)*q.a;
    else if(q.k==="sway")q.o.rotation.z=Math.sin(x)*q.a;
    else if(q.k==="spinx")q.o.rotation.x=x;
    else if(q.k==="tumble"){q.o.rotation.y=x;q.o.rotation.z=Math.sin(x*.6)*.7;}}
  if(f.o.userData.fade){var al=Math.sin(Math.min(pr,1)*Math.PI);f.o.userData.fade[0].opacity=.9*al;f.o.userData.fade[1].opacity=.75*al;}
}
function sig(cam,ren){var e=cam.matrixWorld.elements,p=cam.projectionMatrix.elements;return [e[12],e[13],e[14],e[8],e[9],e[10],p[0],p[5],ren.domElement.width,ren.domElement.height].map(function(v){return Math.round(v*50);}).join(",");}

function update(now){
  var m=S.main;if(!m)return;var t0=performance.now(),t=(now-S.t0)/1000,T=S.T,cam=m.cam;
  if(m.D.parent!==m.scene)m.scene.add(m.D);
  if(m.sky){m.sky.position.copy(cam.position);m.sky.scale.setScalar(cam.far*.85);m.sky.material.uniforms.uT.value=RM?0:t;m.sky.updateMatrix();}
  if(m.fx)m.fx.userData.U.uT.value=RM?3:t;
  if(m.ground&&m.floorObj){m.ground.matrix.copy(m.floorObj.matrixWorld);}
  if(m.ground)m.ground.userData.U.uGl.value=m.th.gr.pulse?(RM?.9:.82+.18*Math.sin(t*1.2)):1;   /* 빛나는 바닥 무늬: 5초에 한 번 천천히 숨쉼 */
  for(var i=0;i<m.props.length;i++){var g=m.props[i].userData.glow;if(g){var k=RM?1:.88+.12*Math.sin(t*1.1+m.props[i].userData.ph);g[0].emissiveIntensity=1.2*k;g[1].opacity=.7*k;}}
  var ta=RM?3:t;   /* 움직임 줄이기면 멈춘 모습 하나 */
  for(i=0;i<m.props.length;i++){var an=m.props[i].userData.an;if(!an)continue;var ph=m.props[i].userData.ph;
    for(var j=0;j<an.length;j++){var q=an[j],o=q.o;
      if(q.t==="spin")o.rotation[q.ax]=ta*q.sp+ph;
      else if(q.t==="bob")o.position.y=q.y0+Math.sin(ta*q.sp+(q.ph||0)+ph)*q.a;
      else if(q.t==="sway")o.rotation[q.ax]=Math.sin(ta*q.sp+(q.ph||0)+ph)*q.a;
      else if(q.t==="smoke"){var u=(ta*q.sp+q.off+ph)%1;o.position.set(q.x+u*q.dx,q.y+u*q.h,q.z);o.scale.setScalar(q.s*(.55+u*1.3));o.material.opacity=q.op*Math.sin(u*Math.PI);}}}
  flyUpdate(now,t);
  if(m.fx&&m.th.gust&&!RM){var gp=(t%13)/4,env=gp<1?Math.pow(Math.sin(gp*Math.PI),2):0,dt=Math.min(.1,Math.max(0,t-(m.lastT||t)));m.gu=(m.gu||0)+env*dt*1.6;m.fx.userData.U.uG.value=m.gu;}
  var pdt=Math.max(0,t-(m.lastT==null?t:m.lastT));m.lastT=t;
  for(i=0;i<m.props.length;i++){var pu=m.props[i].userData;if(pu.k===pu.show)continue;
    pu.k=RM?pu.show:pu.show>pu.k?Math.min(1,pu.k+Math.min(.06,pdt)/.45):Math.max(0,pu.k-Math.min(.06,pdt)/.3);m.props[i].visible=pu.k>.01;m.props[i].scale.setScalar(pu.s*Math.max(.01,pu.k*(2-pu.k)));}
  /* 카메라가 움직였으면 멈춘 뒤에 살핌(settle: 자리는 그대로). 화면이 첫 화면 ↔ 판 ↔ 꾸미기로 바뀌었으면 새로 잡음(layout) */
  var s=sig(cam,m.ren),vk=viewKey();
  if(m.vk==null){m.vk=vk;m.t0=now;}
  if(vk!==m.vk){m.vk=vk;m.vkAt=now;}
  if(s!==m.sig){m.sigAt=now;m.sig=s;}
  if(m.vkAt){if(now-m.vkAt>350&&(!m.sigAt||now-m.sigAt>350||now-m.vkAt>1500)){m.vkAt=0;layout();}}
  else if(m.sigAt&&now-m.sigAt>350){m.sigAt=0;settle();}
  if(now-(m.lastCheck||0)>2500){m.lastCheck=now;var c=m.scene.children.length;if(c!==m.nChild){m.nChild=c;if(now-m.t0<4000)layout();else settle();}}
  S.stat.upd++;S.stat.updMs+=performance.now()-t0;
}

/* ───────── three.js 그리기에 끼어들기 ───────── */
function qualifies(ren,sc,cam){
  if(!sc||!sc.isScene||!cam||!cam.isPerspectiveCamera||ren.getRenderTarget())return false;
  var c=ren.domElement,w=c.clientWidth,h=c.clientHeight;return w*h>=innerWidth*innerHeight*.3;
}
function wrapRen(ren){
  /* 게임의 렌더러마다 그리기 함수를 감쌈(three r160 은 함수가 렌더러 안에 있음): 한 장에 그린 순서를 적어 두었다가 다시 그릴 때 그대로 씀 */
  if(ren.__g3th)return;ren.__g3th=1;var T=S.T,oR=ren.render,oCD=ren.clearDepth,oC=ren.clear,vp=new T.Vector4(),scs=new T.Vector4();
  ren.__g3oCD=oCD;ren.__g3oC=oC;
  ren.render=function(sc,cam){
    if(S.on&&!S.rep){
      if(S.fid!==S.recFid||S.seqRen!==this){S.recFid=S.fid;S.seq=[];S.seqRen=this;}
      if(!this.getRenderTarget()){this.getViewport(vp);this.getScissor(scs);S.seq.push({k:"r",sc:sc,cam:cam,ac:this.autoClear,vp:vp.clone(),s:scs.clone(),st:this.getScissorTest(),w:this.domElement.width,h:this.domElement.height});}
      if(S.main&&this===S.main.ren)S.lastGame=performance.now();
    }
    S.inR++;try{return oR.apply(this,arguments);}finally{S.inR--;}   /* 그리는 중에 three 가 스스로 부르는 clear 는 적지 않음 */
  };
  ren.clearDepth=function(){if(S.on&&!S.rep&&!S.inR&&this===S.seqRen&&S.recFid===S.fid)S.seq.push({k:"cd"});return oCD.apply(this,arguments);};
  ren.clear=function(){if(S.on&&!S.rep&&!S.inR&&this===S.seqRen&&S.recFid===S.fid)S.seq.push({k:"c",a:[].slice.call(arguments)});return oC.apply(this,arguments);};
}
function patch(T){
  if(S.patched)return;S.patched=1;
  var P=T.Scene.prototype,old=P.onBeforeRender,vp=new T.Vector4();
  /* three 는 장면을 그리기 직전에 scene.onBeforeRender(렌더러, 장면, 카메라, 대상) 을 부름 → 게임 코드 없이 렌더러·장면·카메라를 알아냄 */
  P.onBeforeRender=function(ren,sc,cam,rt){
    try{
      if(S.on&&!rt&&ren){
        wrapRen(ren);
        if(!S.main&&qualifies(ren,sc,cam))attach(ren,sc,cam);
        else if(S.main&&sc!==S.main.scene&&ren===S.main.ren&&qualifies(ren,sc,cam)&&performance.now()-(S.main.seen||0)>1500){detach();attach(ren,sc,cam);}   /* 게임이 장면을 새로 만든 경우 */
        if(S.main&&sc===S.main.scene){S.main.seen=performance.now();
          if(cam!==S.main.cam&&cam.isPerspectiveCamera&&ren.getViewport(vp).z>=ren.domElement.clientWidth*.6)S.main.cam=cam;
          if(cam===S.main.cam&&S.updF!==S.fid){S.updF=S.fid;update(performance.now());}}
      }
    }catch(e){if(!S.err){S.err=1;try{console.warn("theme3d",e);}catch(_){}}}
    return old.apply(this,arguments);
  };
  requestAnimationFrame(loop);
}
var _v4,_s4;
function replay(){
  var ren=S.seqRen,T=S.T;if(!ren||!S.seq.length)return;
  if(S.seq[0].w!==ren.domElement.width||S.seq[0].h!==ren.domElement.height)return;
  _v4=_v4||new T.Vector4();_s4=_s4||new T.Vector4();
  var ac=ren.autoClear,st=ren.getScissorTest();ren.getViewport(_v4);ren.getScissor(_s4);
  S.rep=true;
  try{S.seq.forEach(function(s){
    if(s.k==="r"){ren.autoClear=s.ac;ren.setViewport(s.vp);ren.setScissor(s.s);ren.setScissorTest(s.st);ren.render(s.sc,s.cam);}
    else if(s.k==="cd")ren.__g3oCD.call(ren);else ren.__g3oC.apply(ren,s.a);
  });}catch(e){}
  S.rep=false;ren.autoClear=ac;ren.setViewport(_v4);ren.setScissor(_s4);ren.setScissorTest(st);S.stat.reps++;
}
function loop(now){
  requestAnimationFrame(loop);S.fid++;
  if(!S.on||!S.main||RM||document.hidden)return;
  var step=GPU.soft?50:MOB?40:33;
  if(now-S.lastGame<step*3.5)return;      /* 게임이 스스로 그리고 있으면 맡겨 둠 */
  if(now-S.lastRep<step-2)return;
  S.lastRep=now;S.updF=-1;replay();
}

/* ───────── 켜고 끄기 ───────── */
function nk(k){return String(k||"").replace(/^th_/,"").replace(/_/g,"");}   /* 상점 id(th_g3_pub) → 테마 이름(g3pub) */
function poke(){try{window.dispatchEvent(new Event("resize"));}catch(e){}}   /* 쉬고 있는 게임이 한 장 다시 그리게 */
function set(k){
  k=nk(k);if(!THEMES[k])k="";
  if(k===S.key&&(k?S.on:true))return;
  S.key=k;
  if(S.main){detach();}
  if(!k){S.on=false;poke();return;}
  S.on=true;
  if(PF.no3d){poke();return;}   /* 테마 이름만 알려 주고 3D 는 그리지 않음 */
  if(S.T){patch(S.T);poke();return;}
  import("three").then(function(T){S.T=T;V3=new T.Vector3();V3b=new T.Vector3();BX=new T.Box3();BX2=new T.Box3();patch(T);poke();},function(){S.on=false;});
}
window.G3TH3D={set:set,key:function(){return S.key;},list:function(){return Object.keys(THEMES).map(function(k){return {k:k,n:THEMES[k].n};});},has:function(k){return !!THEMES[nk(k)];},
  stat:function(){var m=S.main;return {key:S.key,on:S.on,attached:!!m,props:m?m.props.length:0,ground:!!(m&&m.ground),floor:!!(m&&m.floorObj),reps:S.stat.reps,upd:S.stat.upd,updMsAvg:S.stat.upd?+(S.stat.updMs/S.stat.upd).toFixed(3):0,fly:m&&m.flyer?m.flyer.k+(m.flyer.o.visible?"":"(숨김)"):null,band:m&&m.band?(m.band.t==="h"?[+m.band.y0.toFixed(2),+m.band.y1.toFixed(2)]:m.band.list.map(function(d){return d.s+":"+d.c.toFixed(2);})):null,sig:m?m.props.filter(function(p){return p.userData.an;}).length:0,info:m&&m.info?{asp:+m.info.aspect.toFixed(2),av:m.info.avoid.length,R:m.info.R,rad:+m.info.rad.toFixed(2),dist:+m.info.dist.toFixed(2),gy:+m.info.gy.toFixed(3)}:null};},
  relayout:function(){layout(true);},
  fly:function(k,x,y){var m=S.main;if(PF.fly===false||!m||!m.th.fly)return false;if(!m.band){if(x==null)return "no-band";m.band={t:"h",y0:-.1,y1:.1};}flyStart(performance.now(),k);if(!m.flyer)return "no-band";if(x!=null)m.flyer.pin=[x,y];return m.flyer.k;}};   /* 시험용: fly("dragon",0,0) 은 화면 한 곳에 붙잡아 둠 */

/* ───────── 어떤 테마를 쓸지: 미리보기 주소 → 내 장착 테마 ───────── */
var LS="g3-th3d";
function lsGet(){try{return localStorage.getItem(LS)||"";}catch(e){return "";}}
function lsSet(v){try{if(v)localStorage.setItem(LS,v);else localStorage.removeItem(LS);}catch(e){}}
var force=PV?Q.get("theme"):null;
if(force){set(force==="off"?"":force);return;}
if(Q.has("nodb")){return;}
var pre=lsGet();if(pre)set(pre);   /* 지난번 장착 테마를 먼저(화면이 뒤늦게 바뀌지 않게), 서버 답으로 다시 맞춤 */
window.addEventListener("g3theme",function(e){var k=e&&e.detail?String(e.detail.key||""):"";lsSet(nk(k));set(k);});
var tries=0;
(function wait(){
  var A=window.G3ACCT,acc=A&&A._k&&A._k.acc&&A._k.acc();
  if(acc&&acc.uid&&N.sb){N.sb().then(function(c){return c.from("profiles").select("eq_theme").eq("id",acc.uid).single();}).then(function(r){var v=r&&r.data&&r.data.eq_theme?nk(r.data.eq_theme):"";lsSet(v);set(v);},function(){});return;}
  if(++tries>40){lsSet("");set("");return;}   /* 로그인하지 않았으면 끔 */
  setTimeout(wait,500);
})();
})();
