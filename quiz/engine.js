/* 퀴즈쇼 규칙: 문제 30개 고르기, 보기 섞기, 맞힘 판정, 등수, 봇.
   문제는 bank.js(window.QZB) 한 줄 = [분야, 난이도 1~3, 문제, 정답, 오답, 오답, 오답, 근거]. 9번째 칸이 있는 줄(trap.js)은 버저 모드에만 나옴.
   - 한 판 30문제. 분야 11개가 고르게(분야마다 2문제 + 무작위 분야 8문제) 나오고, 앞쪽은 쉬운 문제, 뒤로 갈수록 어려운 문제.
   - 보기 4개(A·B·C·D)의 순서는 문제마다 섞음(24가지 중 하나).
   - 등수: 맞힌 수가 많은 순, 같으면 맞힌 문제에 걸린 시간을 더한 값이 짧은 순. 둘 다 같으면 같은 등수.
   이 파일은 node 에서도 돌아가게 window 만 씁니다(시험용). */
(function(){
"use strict";
var W=typeof window!=="undefined"?window:globalThis;
var CAT=[["ko","한국사","#e8604c"],["wh","세계사","#c98a4b"],["sc","물리·화학","#4fb3d9"],["bi","생물·몸","#9bc53d"],["ea","지구·우주","#6a6fd8"],
  ["ge","지리","#2fa58e"],["la","우리말","#f0b429"],["ar","예술·문학","#d46fb0"],["ma","수학·논리","#5aa0ff"],["li","생활 상식","#ff9f5a"],["sp","스포츠","#3cc47c"]];
var NQ=30,BANDS=[[1,9],[2,13],[3,8]];          /* 쉬움 9 · 보통 13 · 어려움 8 */
var PERM=[];(function f(a,r){if(!a.length){PERM.push(r);return;}for(var i=0;i<a.length;i++)f(a.slice(0,i).concat(a.slice(i+1)),r.concat([a[i]]));})([0,1,2,3],[]);
var LET=["A","B","C","D"];
function bank(){return W.QZB||[];}
function rint(r,n){return Math.floor(r()*n)%n;}
function shuf(a,r){for(var i=a.length-1;i>0;i--){var j=rint(r,i+1),t=a[i];a[i]=a[j];a[j]=t;}return a;}
/* 문제마다 바뀌지 않는 번호: 문제 글로 만든 6글자(문제를 더하거나 순서를 바꿔도 그대로). */
var IDS=null,IDX=null;
function hid(t){var h=2166136261;for(var i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return ("00000"+h.toString(36)).slice(-6);}
function ids(){var B=bank();if(!IDS||IDS.length!==B.length){IDS=B.map(function(b){return hid(b[2]);});IDX={};IDS.forEach(function(x,i){IDX[x]=i;});}return IDS;}
/* 30문제 고르기. r = 0~1 난수, seen = {문제 번호(6글자): 이 판 사람 가운데 본 사람 수}.
   칸마다 본 사람이 가장 적은 문제를 고르고(같으면 맞는 난이도 먼저, 그다음 무작위), 모두 본 분야에서만 본 문제가 다시 나옴. */
function pick(r,seen){
  var B=bank(),I=ids(),by={},used={},i,j;seen=seen||{};
  for(i=0;i<B.length;i++){if(B[i][8])continue;var k=B[i][0]*3+(B[i][1]-1);(by[k]=by[k]||[]).push(i);}
  var cats=[];for(i=0;i<CAT.length;i++)cats.push(i,i);
  var extra=shuf(CAT.map(function(c,i){return i;}),r).slice(0,NQ-cats.length);cats=shuf(cats.concat(extra),r);
  var out=[];
  BANDS.forEach(function(b){
    var band=[];
    for(var n=0;n<b[1];n++){
      var c=cats[out.length+band.length],q=-1,tries=[b[0],b[0]===1?2:b[0]===3?2:1,b[0]===2?3:b[0]===1?3:1],best=1e9,L=[];
      for(var x=0;x<tries.length;x++){
        (by[c*3+tries[x]-1]||[]).forEach(function(id){
          if(used[id])return;var sc=(seen[I[id]]||0)*10+x;
          if(sc<best){best=sc;L=[id];}else if(sc===best)L.push(id);
        });
      }
      if(L.length)q=L[rint(r,L.length)];
      if(q<0){var all=[];for(j=0;j<B.length;j++)if(!used[j]&&!B[j][8])all.push(j);q=all[rint(r,all.length)];}
      used[q]=1;band.push(q);
    }
    /* 같은 분야가 잇달아 나오지 않게 한 번 고르게 놓음 */
    band=shuf(band,r);
    for(var a=1;a<band.length;a++){
      var prev=a===1&&out.length?out[out.length-1]:band[a-1];
      if(B[band[a]][0]!==B[prev][0])continue;
      for(var z=a+1;z<band.length;z++)if(B[band[z]][0]!==B[prev][0]){var tq=band[a];band[a]=band[z];band[z]=tq;break;}
    }
    out=out.concat(band);
  });
  return {qs:out,pm:out.map(function(){return rint(r,24);})};
}
/* i번째 문제(화면에 보이는 모양). ans = 정답 자리(0~3) */
function q(g,i){
  var id=g.qs[i],b=bank()[id];if(!b) return null;
  var pm=PERM[g.pm[i]%24]||PERM[0],opts=pm.map(function(x){return b[3+x];});
  return {id:id,cat:b[0],cn:CAT[b[0]][1],cc:CAT[b[0]][2],d:b[1],text:b[2],opts:opts,ans:pm.indexOf(0),src:b[7]};
}
function ans(g,i){var pm=PERM[g.pm[i]%24]||PERM[0];return pm.indexOf(0);}
/* 등수: [{c 맞힌 수, t 맞힌 문제에 걸린 ms 합}] → 등수 배열 */
function ranks(P){
  return P.map(function(p){var r=1;P.forEach(function(o){if(o.c>p.c||(o.c===p.c&&o.t<p.t))r++;});return r;});
}
/* 봇: 맞힐 확률은 수준과 문제 난이도로, 고르는 데 걸리는 시간은 글 길이와 수준으로 */
var ACC={1:.5,2:.68,3:.86},DADJ={1:.13,2:0,3:-.15},SPD={1:1.25,2:1,3:.8};
function bot(qq,lv,r,qt){
  var p=Math.max(.15,Math.min(.97,(ACC[lv]||.68)+(DADJ[qq.d]||0))),ok=r()<p,k=qq.ans;
  if(!ok){var o=[0,1,2,3].filter(function(x){return x!==qq.ans;});k=o[rint(r,3)];}
  var ms=(1600+qq.text.length*38+r()*3200)*(SPD[lv]||1)*(ok?1:1.15);
  if(r()<.08)ms+=qt*.4;                       /* 가끔 오래 고민 */
  ms=Math.round(Math.min(qt-500,Math.max(900,ms)));
  if(r()<(lv===1?.05:.02))k=-1;               /* 아주 가끔 시간 안에 못 고름 */
  return {k:k,ms:ms};
}
W.QZ={CAT:CAT,NQ:NQ,PERM:PERM,LET:LET,pick:pick,id:function(i){return ids()[i];},idx:function(h){ids();return IDX.hasOwnProperty(h)?IDX[h]:-1;},hid:hid,q:q,ans:ans,ranks:ranks,bot:bot,size:function(){return bank().length;}};
})();
