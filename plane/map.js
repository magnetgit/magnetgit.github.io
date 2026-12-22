/* 집 안 비행기: 맵(그림 없음). 한 줄로 이어진 긴 집과 집 밖.
   좌표: x 오른쪽, y 위, z 앞으로 간 거리(출발 널빤지 끝이 약 0). 1 = 실제 10cm.
   - PR[종류] 는 가구 모양이자 부딪힘 상자: [모양 b상자 c원기둥 s타원 k원뿔, 색, 가운데 x,y,z, 폭,높이,깊이, 옵션]. 옵션 n=부딪히지 않음, s=푹신함(덜 다침)
   - 가구는 R(종류,x,z,{y 바닥에서 높이, r 90도 돌린 횟수, k 배율, m 움직임, c 색}) 로 놓음. 매다는 것(hang)은 천장 아래에 자동으로 매달림. */
(function(root){
"use strict";
var W="#b98a5a",WD="#8f6540",WL="#d9b483",CR="#f6ecd6",RD="#d8604c",TE="#4f9d96",YL="#f0bf58",GN="#6fa85c",GD="#4c8046",BL="#6b93c4",PK="#e9a6a0",GY="#aeb6bd",DK="#4a4f5a",WH="#fbfaf5";
var PR={
  sofa:[["b",TE,0,2,0,20,3.4,8.6],["b",TE,0,5.4,-3.2,20,5.2,2.6],["b","#5fb0a8",-5,4,1,8.6,1.4,6,"s"],["b","#5fb0a8",5,4,1,8.6,1.4,6,"s"],["b","#438a84",-9.1,3.6,0,1.8,4.8,9],["b","#438a84",9.1,3.6,0,1.8,4.8,9]],
  armchair:[["b",YL,0,2.2,0,9,3.6,8.6],["b",YL,0,6,-3.3,9,6,2.4],["b","#d9a53f",-3.9,3.8,0,1.2,4.6,9],["b","#d9a53f",3.9,3.8,0,1.2,4.6,9]],
  coffee:[["b",W,0,4.1,0,12,.8,6],["c",WD,-5,1.9,-2.2,.7,3.8,.7],["c",WD,5,1.9,-2.2,.7,3.8,.7],["c",WD,-5,1.9,2.2,.7,3.8,.7],["c",WD,5,1.9,2.2,.7,3.8,.7]],
  shelf:[["b",W,-4.2,10,0,.6,20,3.5],["b",W,4.2,10,0,.6,20,3.5],["b",WD,0,10,-1.5,8.4,20,.5],["b",W,0,.4,0,8.4,.8,3.5],["b",W,0,5.2,0,8.4,.6,3.5],["b",W,0,10.2,0,8.4,.6,3.5],["b",W,0,15.2,0,8.4,.6,3.5],["b",W,0,19.7,0,8.4,.6,3.5],
    ["b",RD,-2.6,2.8,.2,2.4,4,2.6],["b",BL,.2,2.5,.2,2.6,3.4,2.6],["b",YL,2.7,2.7,.2,2,3.8,2.6],["b",GN,-2.4,7.4,.2,3,3.6,2.6],["b",CR,1.6,7.2,.2,3.8,3.2,2.6],["b",BL,-2,12.4,.2,3.6,3.8,2.6],["b",RD,2.2,12.2,.2,3,3.4,2.6],["b",TE,-.6,17.3,.2,5.6,3.6,2.6]],
  lamp:[["c",WD,0,.3,0,4,.6,4],["c",WD,0,6,0,.5,11,.5],["c",CR,0,13.6,0,4,4.4,4]],
  chandelier:[["c",DK,0,-1.5,0,.25,3,.25],["c",YL,0,-3.4,0,7.6,.7,7.6],["s",WH,-3,-4.6,0,1.5,2,1.5],["s",WH,3,-4.6,0,1.5,2,1.5],["s",WH,0,-4.6,-3,1.5,2,1.5],["s",WH,0,-4.6,3,1.5,2,1.5],["s",YL,0,-4.8,0,1.8,2.2,1.8]],
  tv:[["b",W,0,2.2,0,16,4.4,4],["b",DK,0,8.8,0,14,8,.9],["b","#7fa9c9",0,8.8,.5,12.8,6.9,.2,"n"]],
  plant:[["c","#c9764f",0,1.8,0,3.6,3.6,3.6],["s",GN,0,6.4,0,4.8,5.4,4.8,"s"],["s",GD,-1,9,.4,3,3.8,3,"s"]],
  table:[["b",W,0,7,0,16,1,26],["b",WD,-7,3.2,-12,1.1,6.4,1.1],["b",WD,7,3.2,-12,1.1,6.4,1.1],["b",WD,-7,3.2,12,1.1,6.4,1.1],["b",WD,7,3.2,12,1.1,6.4,1.1]],
  chair:[["b",WL,0,4.2,0,4.5,.7,4.5],["b",WL,0,7,-2,4.5,4,.5],["b",WD,-1.9,2,-1.9,.5,4,.5],["b",WD,1.9,2,-1.9,.5,4,.5],["b",WD,-1.9,2,1.9,.5,4,.5],["b",WD,1.9,2,1.9,.5,4,.5]],
  pendant:[["c",DK,0,-3,0,.2,6,.2],["k",RD,0,-6.6,0,5,2.8,5]],
  fridge:[["b","#dfe8e4",0,9,0,9,18,8],["b","#c9d6d1",0,11.6,4.05,8.6,.25,.2,"n"],["b",GY,-3.4,8,4.3,.5,4,.5,"n"],["b",GY,-3.4,14.4,4.3,.5,3.4,.5,"n"]],
  counter:[["b",CR,0,4.1,0,12,8.2,5.6],["b",GY,0,8.6,0,12,.8,6],["b",WL,-3,4.4,2.9,5.2,6.6,.2,"n"],["b",WL,3,4.4,2.9,5.2,6.6,.2,"n"]],
  cabinet:[["b",CR,0,-3.5,0,12,7,4],["b",WL,-3,-3.5,2.1,5.2,6,.2,"n"],["b",WL,3,-3.5,2.1,5.2,6,.2,"n"]],
  kettle:[["c",RD,0,1.3,0,3,2.6,3],["s",DK,0,2.9,0,.8,.8,.8],["c",DK,1.6,1.8,0,.6,1.6,.6]],
  washer:[["b",WH,0,4.5,0,7,9,7],["c","#8fb6cc",0,4.4,3.4,.1,.1,.1,"n"],["s","#7ba6bf",0,4.2,3.2,4.6,4.6,1.4,"n"],["b",GY,0,8.1,3.55,6.4,1,.2,"n"]],
  fan:[["c",DK,0,.3,0,4,.6,4],["c",GY,0,4.4,0,.6,8,.6],["b",TE,0,10,0,6,6,1.4],["s",WH,0,10,.7,1.4,1.4,1,"n"]],
  box:[["b","#c99a62",0,2.5,0,5,5,5],["b","#e6cfa0",0,5,0,1,.12,5,"n"],["b","#e6cfa0",0,3.6,2.5,1,2.8,.12,"n"]],
  trunk:[["b","#9a5a3c",0,3,0,8,6,5],["b",YL,-2.4,3,0,.6,6.1,5.1,"n"],["b",YL,2.4,3,0,.6,6.1,5.1,"n"]],
  books:[["b",BL,0,.6,0,4,1.2,3],["b",RD,.2,1.8,0,3.6,1.2,2.8],["b",YL,-.2,2.9,0,3.8,1,2.9],["b",GN,.1,3.7,0,3.2,.6,2.6]],
  blocks:[["b",RD,-1.3,1.2,0,2.4,2.4,2.4],["b",BL,1.3,1.2,0,2.4,2.4,2.4],["b",YL,0,3.7,0,2.4,2.4,2.4]],
  shoes:[["b",W,0,5,0,12,10,4],["b",WL,-3,5,2.05,5.4,8.6,.2,"n"],["b",WL,3,5,2.05,5.4,8.6,.2,"n"]],
  coat:[["c",WD,0,.3,0,4.6,.6,4.6],["c",WD,0,8.4,0,.6,16.8,.6],["b",BL,1.5,10.5,0,2.4,7.6,3,"s"],["b",RD,-1.6,11,0,2.2,6.4,2.8,"s"]],
  ball:[["s",RD,0,2,0,4,4,4],["s",WH,0,2,0,4.06,1,4.06,"n"]],
  clock:[["b",WD,0,10,0,5,20,4],["c",CR,0,16,1.9,.1,.1,.1,"n"],["s",CR,0,16,1.7,3.6,3.6,.8,"n"],["b",YL,0,7,2.05,2.4,7,.2,"n"]],
  curtain:[["b",PK,0,-9,0,8,18,.9,"s"]],
  sheet:[["b",WH,0,-5,0,9,10,.5,"s"]],
  towel:[["b",TE,0,-3.6,0,4,7.2,.5,"s"]],
  rope:[["b",GY,0,0,0,1,.18,.18,"n"]],
  cat:[["s","#e2a45e",0,2.4,0,3,3.6,6],["s","#e9b676",0,5.2,2.6,3,2.8,2.8],["k","#e2a45e",-.9,6.8,2.6,.9,1.2,.7],["k","#e2a45e",.9,6.8,2.6,.9,1.2,.7],["s",DK,-.6,5.5,3.9,.4,.5,.2,"n"],["s",DK,.6,5.5,3.9,.4,.5,.2,"n"],["c","#e2a45e",0,4.6,-3.4,.7,4,.7,"n"]],
  /* 비행기를 노리는 방해꾼(hunt.js) */
  vacuum:[["c","#e9ecef",0,1,0,7,1.7,7],["c","#8fb8a8",0,1.95,0,4.4,.3,4.4],["s",YL,-1.1,1.3,3.3,.7,.5,.4,"n"],["s",YL,1.1,1.3,3.3,.7,.5,.4,"n"]],
  cannon:[["b",WD,0,1.6,0,3,1,4.6],["c",RD,-2,1.7,.4,.7,3.4,3.4,"n"],["c",RD,2,1.7,.4,.7,3.4,3.4,"n"],["s",TE,0,3.6,-.8,3.2,3.2,3.6],["s",TE,0,4.3,1,2.6,2.6,3.6],["s",DK,0,4.9,2.5,1.9,1.9,.7,"n"]],
  magpie:[["s","#2f3440",0,0,0,1.8,1.6,4],["s",WL,0,-.35,.3,1.5,1.2,2.4,"n"],["s","#2f3440",0,.5,1.9,1.4,1.3,1.4,"n"],["k",YL,0,.4,2.7,.4,.4,.7,"n"],["b","#3c5f8c",-2.1,.3,0,3,.2,1.5,"n"],["b","#3c5f8c",2.1,.3,0,3,.2,1.5,"n"],["b","#2f3440",0,.1,-2.5,.8,.2,2,"n"]],
  beam:[["b",WD,0,0,0,1,1.4,1.4]],
  tree:[["c",WD,0,5,0,1.8,10,1.8],["s",GN,0,13.4,0,12,11,12,"s"],["s",GD,1.5,17,1,8,6,8,"s"]],
  bush:[["s",GN,0,1.8,0,6,4,6,"s"]],
  bench:[["b",W,0,3.8,0,12,.7,4.4],["b",W,0,6.4,-2.2,12,2.6,.5],["b",DK,-5,1.8,0,.6,3.6,4],["b",DK,5,1.8,0,.6,3.6,4]],
  lampost:[["c",DK,0,12,0,.8,24,.8],["s",CR,0,24.6,0,3,2.8,3],["c",DK,0,.5,0,2,1,2]],
  mailbox:[["c",WD,0,4,0,.7,8,.7],["b",RD,0,9.2,0,3.4,3.4,4]],
  slide:[["b",YL,0,14.6,-8,8,.8,7],["b",BL,-3.6,7.2,-10.6,.8,14.4,.8],["b",BL,3.6,7.2,-10.6,.8,14.4,.8],["b",BL,-3.6,7.2,-5,.8,14.4,.8],["b",BL,3.6,7.2,-5,.8,14.4,.8],["b",RD,0,12,-2.8,5,1,4],["b",RD,0,9,1,5,1,4],["b",RD,0,6,4.8,5,1,4],["b",RD,0,3,8.6,5,1,4]],
  swing:[["c",BL,-11.4,9,0,.8,18,.8],["c",BL,11.4,9,0,.8,18,.8],["b",BL,0,17.6,0,24,.8,.8],["b",WL,-5,4,0,4,.5,2],["b",WL,5,4,0,4,.5,2],["c",GY,-6.6,10.6,0,.15,13,.15,"n"],["c",GY,-3.4,10.6,0,.15,13,.15,"n"],["c",GY,6.6,10.6,0,.15,13,.15,"n"],["c",GY,3.4,10.6,0,.15,13,.15,"n"]],
  fence:[["b",WH,0,5,0,12,.8,.5],["b",WH,0,2.4,0,12,.8,.5],["b",WH,-4.8,3.4,0,1.2,6.8,.7],["b",WH,-1.6,3.4,0,1.2,6.8,.7],["b",WH,1.6,3.4,0,1.2,6.8,.7],["b",WH,4.8,3.4,0,1.2,6.8,.7]],
  bin:[["c",TE,0,3.6,0,4.6,7.2,4.6],["c",DK,0,7.5,0,5,.8,5]],
  arch:[["c",RD,-9,9,0,1.4,18,1.4],["c",RD,9,9,0,1.4,18,1.4],["b",YL,0,18.8,0,20.6,3,1.4]]
};
var HANG={chandelier:1,pendant:1,curtain:1,sheet:1,towel:1,cabinet:1};
/* 1스테이지 바닥 높이: 다락 널빤지(비탈) → 계단 → 평평 */
var LIP=4,STEPS=11,ST_TOP=36,ST_END=92;
/* 다락 점프대: 곧은 내리막(기울기 RD0) → 끝 16 구간에서 둥글게 휘어 올라감(끝 기울기 RUP). 그림·미끄러짐·바닥이 모두 이 곡선 하나를 씀 */
var RD0=.42,RUP=.28,RC=-12,RY=45.1;
function rampY(z){var d=z-RC;return d<0?RY-RD0*d:RY-RD0*d+(RD0+RUP)/(2*(LIP-RC))*d*d;}
function rampS(z){var d=z-RC;return d<0?-RD0:-RD0+(RD0+RUP)/(LIP-RC)*Math.min(d,LIP-RC);}
function floor1(z){if(z<LIP)return rampY(z);if(z>=ST_END)return 0;var i=Math.floor((z-LIP)/((ST_END-LIP)/STEPS));return ST_TOP*(1-i/STEPS);}

/* 한 코스: 다락에서 놀이터까지 끊김 없이 이어짐. 집 밖 물건의 자리는 현관문(DOOR)부터 잰 거리로 적고 course() 가 더함 */
var DOOR=900;
function inside(){
  var S={len:DOOR+960,door:DOOR,floor:floor1,start:-34,rooms:[
    {z0:-44,z1:4,hw:15,c:66,n:"다락방",w:"attic",f:"wood"},{z0:4,z1:92,hw:15,c:66,n:"계단",w:"attic",f:"wood"},
    {z0:92,z1:300,hw:27,c:60,n:"거실",w:"living",f:"wood"},{z0:300,z1:450,hw:22,c:32,n:"식당",w:"dining",f:"wood"},
    {z0:450,z1:640,hw:20,c:28,n:"주방",w:"kitchen",f:"tile"},{z0:640,z1:790,hw:16,c:25,n:"세탁실",w:"laundry",f:"tile"},
    {z0:790,z1:900,hw:17,c:27,n:"현관",w:"living",f:"wood"}],
    doors:[{z:92,x:0,w:26,h:54},{z:300,x:-7,w:15,h:23},{z:450,x:5,w:14,h:21},{z:640,x:-5,w:12,h:19},{z:790,x:3,w:12,h:19},{z:900,x:0,w:12,h:20,end:1}],it:[],zones:[]};
  function R(k,x,z,o){S.it.push(Object.assign({k:k,x:x,z:z},o||{}));}
  /* 다락: 널빤지 옆 잡동사니(부딪히지 않는 자리) */
  R("trunk",-11,-26);R("box",11,-30);R("box",10.6,-24);R("books",11,-14);R("clock",-12.5,-8);R("beam",0,-10,{y:15,sx:30});R("beam",0,34,{y:32,sx:30});
  /* 계단: 난간 쪽 화분과 책 더미, 가운데는 넓게 */
  R("plant",-11.5,22);R("books",10,38);R("box",-10.5,52);R("plant",11.5,66);R("blocks",-4,82);
  /* 거실: 프로펠러 단계의 무대 + 완성 비행기의 첫 연습 */
  R("shelf",-25,108,{r:1});R("plant",23,112);R("shelf",-25,122,{r:1});
  R("coffee",7,132);R("sofa",8,146,{r:2});R("lamp",-15,150);
  R("chandelier",-3,166,{hy:26,m:{ax:5,T:4.2}});R("cat",-8,178,{h:{},m:{wx:13,T:9}});R("tv",25,176,{r:3});
  R("shelf",-20,204);R("shelf",-10.8,204);R("shelf",-1.6,204);R("plant",22,206);
  R("armchair",15,226,{r:2});R("ball",1,236,{m:{by:12,T:1.7}});
  R("rope",0,254,{y:32,sx:54});R("curtain",12,254,{hy:28});R("curtain",21,254,{hy:28});R("curtain",3,254,{hy:28});R("lamp",-16,252);
  R("chandelier",-8,274,{hy:28,m:{ax:6,T:4.8}});R("sofa",13,284);R("clock",-23,290);
  R("vacuum",10,212,{h:{z1:250}});
  /* 식당: 식탁 위로 갈지 밑으로 갈지, 의자 다리 사이 */
  R("plant",18,310);R("chair",-13,326,{r:1});R("table",0,346);R("chair",-10.6,338,{r:1});R("chair",-10.6,352,{r:1});R("chair",10.6,340,{r:3});R("chair",10.6,354,{r:3});
  R("pendant",0,338,{m:{ax:3,T:3.4}});R("pendant",0,354,{m:{ax:3,T:3.4,ph:1.6}});
  R("shelf",-17,378);R("shelf",-7.6,378);R("shelf",16.6,378);R("chair",4,392,{r:2});R("trunk",-12,398);
  R("table",9,418,{});R("pendant",-10,412);R("fan",-18,424,{r:0});R("lamp",-6,434);
  S.zones.push({z0:424,z1:446,x0:-22,x1:-10,fx:0,fy:0,fz:16,n:"fan"});
  R("cannon",0,442,{h:{}});
  /* 주방: 조리대 줄과 매달린 찬장 사이, 주전자 김은 위로 밀어 줌 */
  R("fridge",-15,464);R("counter",-14,480);R("cabinet",14,474,{});
  R("counter",0,500);R("counter",12,500);R("kettle",2,500,{y:9});S.zones.push({z0:496,z1:506,x0:-2,x1:6,y1:26,fx:0,fy:22,fz:0,n:"steam"});
  R("cabinet",-13,502,{});R("chair",-10,520);R("ball",6,528,{m:{by:10,T:1.5}});
  R("fridge",15,546);R("fridge",5.6,546);R("counter",-13,552);R("pendant",-10,552);
  R("table",-6,582);R("pendant",6,574,{m:{ax:4,T:3}});R("cabinet",-12,592);R("chair",13,588,{r:3});
  R("counter",14,612);R("counter",2,612);R("cabinet",12,612);R("cat",-10,622,{h:{},m:{wx:6,T:7}});
  R("vacuum",2,522,{h:{z1:570}});
  /* 세탁실: 좁고, 빨래는 푹신해서 뚫고 지나가도 덜 다침 */
  R("washer",12,656,{});R("washer",4.6,656);R("rope",0,664,{y:22,sx:32});R("sheet",-9,664,{hy:3});R("towel",-1,664,{hy:3});
  R("box",-12,682);R("box",-12,682,{y:5});R("sheet",8,692,{hy:3,m:{ax:3,T:4}});R("rope",0,692,{y:22,sx:32});R("sheet",-2,692,{hy:3,m:{ax:3,T:4}});
  R("fan",13,714,{r:3});S.zones.push({z0:706,z1:722,x0:-16,x1:12,fx:-13,fy:0,fz:0,n:"fan"});
  R("washer",-11,730);R("washer",-3.6,730);R("shelf",11,742);R("towel",-6,752,{hy:2,m:{ax:3,T:3}});R("towel",1,752,{hy:2,m:{ax:3,T:3,ph:.6}});R("rope",0,752,{y:23,sx:32});R("box",-8,772);R("blocks",10,774);
  R("cannon",6,782,{h:{}});
  /* 현관: 신발장, 옷걸이, 그리고 열린 문 */
  R("shoes",11,812);R("coat",-8,820);R("trunk",2,834);R("pendant",6,836,{m:{ax:5,T:3.2}});R("coat",11,850);R("shoes",-11,856);R("plant",0,866);R("ball",-5,880,{m:{by:8,T:1.4}});R("plant",13,888);R("plant",-13,888);
  return S;
}
function outside(){
  var S={rooms:[
    {z0:0,z1:300,hw:32,c:48,n:"마당",w:"fence",f:"grass"},{z0:300,z1:640,hw:17,c:48,n:"골목",w:"brick",f:"road"},{z0:640,z1:1200,hw:34,c:52,n:"놀이터",w:"fence",f:"sand"}],
    doors:[{z:300,x:0,w:30,h:48,gate:1}],it:[],zones:[]};
  function R(k,x,z,o){S.it.push(Object.assign({k:k,x:x,z:z},o||{}));}
  R("bush",-12,30);R("bush",13,34);R("tree",-17,60);R("mailbox",7,64);R("tree",12,92);R("bench",-8,100,{r:2});
  R("rope",0,126,{y:22,sx:50});R("sheet",-14,126,{y:22,m:{ax:3,T:4}});R("sheet",-3,126,{y:22,m:{ax:3,T:4}});R("sheet",8,126,{y:22,m:{ax:3,T:4}});R("lampost",-26,126);R("lampost",26,126);
  R("tree",-6,160);R("bush",16,164);R("cat",10,182,{h:{},m:{wx:12,T:8}});R("tree",20,196);R("tree",-21,202);R("bench",2,214);R("ball",0,236,{m:{by:16,T:1.8}});
  R("magpie",4,118,{y:24,h:{}});R("magpie",-6,262,{y:26,h:{}});
  R("tree",12,256);R("tree",-14,264);R("fence",-22,286);R("fence",22,286);
  S.zones.push({z0:140,z1:190,x0:-32,x1:32,fx:9,fy:0,fz:0,n:"wind"});
  R("bin",-12,320);R("bin",-7,321);R("lampost",13,330);R("rope",0,352,{y:26,sx:34});R("sheet",-6,352,{y:26,m:{ax:3,T:4}});R("sheet",6,352,{y:26,m:{ax:3,T:4}});
  R("trunk",8,372);R("box",3,374);R("box",3,374,{y:5});R("cat",0,392,{h:{},m:{wx:9,T:6}});R("lampost",-13,404);R("bench",11,414,{r:3});
  R("beam",0,432,{y:14,sx:34});R("rope",0,456,{y:30,sx:34});R("towel",-8,456,{y:30,m:{ax:2,T:3}});R("sheet",2,456,{y:30,m:{ax:2,T:3}});R("bin",-9,470);R("mailbox",9,480);
  R("beam",0,506,{y:9,sx:34});R("beam",0,506,{y:27,sx:34});R("box",-11,528);R("box",-6,529);R("box",-8.5,528,{y:5});R("lampost",12,540);R("ball",2,556,{m:{by:14,T:1.6}});
  R("sheet",-8,580,{y:24,m:{ax:3,T:4}});R("sheet",3,580,{y:24,m:{ax:3,T:4}});R("rope",0,580,{y:24,sx:34});R("bin",11,596);R("bench",-10,612,{r:1});R("lampost",-4,624);
  S.zones.push({z0:530,z1:576,x0:-17,x1:17,fx:-9,fy:0,fz:0,n:"wind"});
  R("cannon",-6,498,{h:{}});R("magpie",0,600,{y:20,h:{}});
  R("tree",-22,672);R("tree",20,684);R("bush",0,690);R("swing",-4,716);R("tree",24,738);R("slide",10,760,{r:2});R("bench",-20,762);R("ball",-8,782,{m:{by:15,T:1.7}});
  R("swing",10,812);R("tree",-18,822);R("cat",0,842,{h:{},m:{wx:14,T:8}});R("slide",-12,866);R("tree",16,876);R("lampost",0,896);R("bush",-14,906);R("bush",14,906);R("tree",-26,926);R("tree",26,926);R("arch",0,950);[[-20,985],[17,1004],[-9,1030],[24,1052],[-24,1078],[5,1100]].forEach(function(a){R("tree",a[0],a[1]);});
  R("vacuum",4,700,{h:{z1:752}});R("cannon",-14,800,{h:{}});R("magpie",6,932,{y:26,h:{}});
  return S;
}
/* 두 구간을 잇기. 방의 o=1 은 지붕이 없는 집 밖 */
function course(){
  var S=inside(),O=outside();
  O.rooms.forEach(function(r){r.z0+=DOOR;r.z1+=DOOR;r.o=1;S.rooms.push(r);});O.doors.forEach(function(d){d.z+=DOOR;S.doors.push(d);});
  O.zones.forEach(function(q){q.z0+=DOOR;q.z1+=DOOR;S.zones.push(q);});O.it.forEach(function(it){it.z+=DOOR;if(it.h&&it.h.z1)it.h.z1+=DOOR;S.it.push(it);});
  return S;
}
/* 가구 → 부딪힘 상자. 움직이는 것은 it.dyn 에 상대 상자로 남김 */
function rot(r,x,z){r=((r||0)%4+4)%4;return r===0?[x,z]:r===1?[z,-x]:r===2?[-x,-z]:[-z,x];}
function boxes(it,room){
  var P=PR[it.k],k=it.s||1,o=[];
  P.forEach(function(p){
    var op=p[8]||"";if(op.indexOf("n")>=0)return;
    var sh=p[0]==="b"?1:p[0]==="c"?.9:.82,sx=(it.k==="beam"||it.k==="rope")?(it.sx||1):1,q=rot(it.r,p[2],p[4]),w=p[5]*sh*sx,d=p[7]*sh,t;
    if((it.r||0)%2){t=w;w=d;d=t;}
    o.push({x:q[0]*k,y:p[3]*k,z:-q[1]*k,w:w*k/2,h:p[6]*(p[0]==="b"||p[0]==="c"?1:.86)*k/2,d:d*k/2,s:op.indexOf("s")>=0?1:0});
  });
  return o;
}
/* 부딪히면 밀리거나 넘어지는 물건의 무게(비행기는 1.2~2.8). 여기 없는 것은 붙박이. LOW = 무게 중심이 낮은 정도 */
var MASS={ball:.8,kettle:1.4,books:2.4,blocks:1.6,box:2,chair:3.6,lamp:3,fan:3.6,plant:6,coat:4.5,trunk:7,bin:4},LOW={lamp:.3,plant:.32,coat:.36,fan:.34,chair:.42};
function body(S,it){
  var a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];it.b.forEach(function(q){[["x","w"],["y","h"],["z","d"]].forEach(function(k,i){a[i]=Math.min(a[i],q[k[0]]-q[k[1]]);b[i]=Math.max(b[i],q[k[0]]+q[k[1]]);});});
  it.mass=MASS[it.k];it.cx=(a[0]+b[0])/2;it.cz=(a[2]+b[2])/2;it.hx=(b[0]-a[0])/2;it.hz=(b[2]-a[2])/2;it.hy=(b[1]-a[1])/2;it.top=b[1];it.bot=a[1];it.cy=a[1]+(b[1]-a[1])*(LOW[it.k]||.46);
}
function roomAt(S,z){for(var i=0;i<S.rooms.length;i++)if(z<S.rooms[i].z1)return S.rooms[i];return S.rooms[S.rooms.length-1];}
var ONE=null;
function build(){
  if(ONE)return ONE;var S=ONE=course();S.bx=[];S.dyn=[];S.hn=[];S.mv=[];S.mgrid={};
  S.it.forEach(function(it,id){
    it.id=id;
    var rm=roomAt(S,it.z),base=it.z<LIP&&it.k!=="beam"?44.9:S.floor(it.z);
    it.by=it.y!=null&&!(HANG[it.k])?base+it.y:HANG[it.k]?(it.y!=null?base+it.y:base+(it.z<92?66-base:rm.c)-(it.hy||0)):base;
    if((it.k==="beam"||it.k==="rope")&&it.y!=null)it.by=base+it.y;
    if(it.k==="cabinet")it.by=base+rm.c-3;
    it.b=boxes(it);
    if(it.h){S.hn.push(it);S.dyn.push(it);return;}
    if(it.m){var r=0;it.b.forEach(function(b){r=Math.max(r,Math.abs(b.z)+b.d);});it.rz=r;S.dyn.push(it);}
    if(MASS[it.k])body(S,it);
    if(it.m)return;
    if(it.mass){S.mv.push(it);for(var c=Math.floor((it.z+it.cz-it.hz-4)/10);c<=Math.floor((it.z+it.cz+it.hz+4)/10);c++)(S.mgrid[c]||(S.mgrid[c]=[])).push(it);}
    else it.b.forEach(function(b){S.bx.push({x:it.x+b.x,y:it.by+b.y,z:it.z+b.z,w:b.w,h:b.h,d:b.d,s:b.s,k:it.k,it:HANG[it.k]&&it.k!=="cabinet"?it:null});});
  });
  /* 방 사이 벽(문틀) */
  S.doors.forEach(function(d){
    var a=roomAt(S,d.z-1),b=roomAt(S,d.z+1),hw=Math.max(a.hw,b.hw)+2,H=Math.max(a.c,b.c)+2,l=d.x-d.w/2,r=d.x+d.w/2;d.hw=hw;d.H=H;
    S.bx.push({x:(-hw+l)/2,y:H/2,z:d.z,w:(l+hw)/2,h:H/2,d:.8,s:0,k:"wall"});S.bx.push({x:(r+hw)/2,y:H/2,z:d.z,w:(hw-r)/2,h:H/2,d:.8,s:0,k:"wall"});
    if(d.h<H-2)S.bx.push({x:d.x,y:(d.h+H)/2,z:d.z,w:d.w/2,h:(H-d.h)/2,d:.8,s:0,k:"wall"});
  });
  S.bx.sort(function(a,b){return (a.z-a.d)-(b.z-b.d);});
  /* 빠른 찾기: z 10 칸마다 상자 번호 */
  S.grid={};S.bx.forEach(function(b,i){for(var c=Math.floor((b.z-b.d-3)/10);c<=Math.floor((b.z+b.d+3)/10);c++)(S.grid[c]||(S.grid[c]=[])).push(i);});
  return S;
}
/* 움직이는 가구가 t 초에 있는 자리(더할 값) */
function off(it,t){var m=it.m;if(!m)return [0,0,0];var a=(t/m.T+(m.ph||0))*Math.PI*2;return [m.ax?Math.sin(a)*m.ax:m.wx?Math.sin(a)*m.wx:0,m.by?Math.abs(Math.sin(a))*m.by:0,m.wx?Math.cos(a):0];}
root.PLMAP={PR:PR,MASS:MASS,HANG:HANG,build:build,roomAt:roomAt,off:off,rot:rot,rampY:rampY,rampS:rampS,LIP:LIP,STEPS:STEPS,ST_TOP:ST_TOP,ST_END:ST_END};
})(typeof window!=="undefined"?window:globalThis);
