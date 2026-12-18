/* 프리셀 규칙. 화면·방과 상관없는 순수 규칙이라 방장·손님·봇·시험이 같이 씁니다(서버 SQL 도 같은 규칙).
   - 카드 번호 c = 숫자*4 + 무늬. 숫자 0=A … 12=K, 무늬 0=♣ 1=◆ 2=♥ 3=♠ (◆♥ 빨강)
   - 배분은 널리 알려진 프리셀 배분 번호 방식(1~32000, 11982 번만 못 풂). 같은 번호면 모두 같은 판.
   - 판 s = {c:[8줄, 아래→위], x:[빈칸 4, 없으면 -1], f:[무늬마다 올린 장수]}
   - 이동 한 번 = 글자 셋: 어디서(0~7 줄, a~d 빈칸) · 어디로(0~7, a~d, f=올리기) · 몇 장(1~d, 36진수) */
(function(root){
"use strict";
var RK="A23456789TJQK",SU=["♣","◆","♥","♠"],SUL="CDHS";
function rank(c){return c>>2;}
function suit(c){return c&3;}
function red(c){var s=c&3;return s===1||s===2;}
/* 배분 번호 → 판. 줄마다 아래(먼저 놓인 것)부터 */
function deal(seed){
  var st=seed>>>0,cards=[],i,j,t;
  for(i=0;i<52;i++)cards.push(51-i);
  for(i=0;i<52;i++){
    st=(st*214013+2531011)%2147483648;
    j=51-((st>>>16)%(52-i));
    t=cards[i];cards[i]=cards[j];cards[j]=t;
  }
  var c=[[],[],[],[],[],[],[],[]];
  for(i=0;i<52;i++)c[i%8].push(cards[i]);
  return {c:c,x:[-1,-1,-1,-1],f:[0,0,0,0]};
}
function clone(s){return {c:s.c.map(function(a){return a.slice();}),x:s.x.slice(),f:s.f.slice()};}
function home(s){return s.f[0]+s.f[1]+s.f[2]+s.f[3];}
function freeCells(s){var n=0;for(var i=0;i<4;i++)if(s.x[i]<0)n++;return n;}
function emptyCols(s,except){var n=0;for(var i=0;i<8;i++)if(i!==except&&!s.c[i].length)n++;return n;}
/* 한 번에 옮길 수 있는 장수: (빈칸+1) × 2^(빈 줄). 빈 줄로 옮길 때는 그 줄은 빼고 셈 */
function cap(s,to){return (freeCells(s)+1)*Math.pow(2,emptyCols(s,to));}
/* 줄 맨 위에서 이어진(색 번갈아, 하나씩 작아지는) 장수 */
function run(a){
  var n=a.length;if(!n)return 0;var k=1;
  while(k<n){var lo=a[n-k],hi=a[n-k-1];if(rank(hi)===rank(lo)+1&&red(hi)!==red(lo))k++;else break;}
  return k;
}
function fromIdx(ch){if(ch>="0"&&ch<="7")return {col:+ch};if(ch>="a"&&ch<="d")return {cell:ch.charCodeAt(0)-97};return null;}
/* 옮길 수 있는지. 맞으면 옮길 카드들(아래→위) */
function check(s,fr,to,n){
  var F=fromIdx(fr),cards;
  if(!F||!(n>=1&&n<=13))return null;
  if(F.cell!=null){if(n!==1||s.x[F.cell]<0)return null;cards=[s.x[F.cell]];}
  else{var a=s.c[F.col];if(n>run(a))return null;cards=a.slice(a.length-n);}
  var b=cards[0];
  if(to==="f"){if(n!==1||s.f[suit(b)]!==rank(b))return null;return cards;}
  var T=fromIdx(to);if(!T||to===fr)return null;
  if(T.cell!=null){if(n!==1||s.x[T.cell]>=0)return null;return cards;}
  var d=s.c[T.col];
  if(d.length){var top=d[d.length-1];if(rank(top)!==rank(b)+1||red(top)===red(b))return null;}
  if(n>1&&n>cap(s,T.col))return null;
  return cards;
}
function apply(s,fr,to,n){
  var cards=check(s,fr,to,n);if(!cards)return false;
  var F=fromIdx(fr);
  if(F.cell!=null)s.x[F.cell]=-1;else s.c[F.col].length-=n;
  if(to==="f")s.f[suit(cards[0])]++;
  else{var T=fromIdx(to);if(T.cell!=null)s.x[T.cell]=cards[0];else Array.prototype.push.apply(s.c[T.col],cards);}
  return true;
}
/* 안전하게 저절로 올려도 되는 카드(A·2 는 언제나, 그 밖은 반대 색 두 무늬가 하나 아래까지 올라가 있을 때) */
function safe(s,c){var r=rank(c);if(s.f[suit(c)]!==r)return false;if(r<=1)return true;var o=red(c)?[0,3]:[1,2];return s.f[o[0]]>=r&&s.f[o[1]]>=r;}
/* 저절로 올리기 한 번. 옮겼으면 그 이동 글자, 없으면 "" */
function autoOne(s){
  var i,c;
  for(i=0;i<4;i++){c=s.x[i];if(c>=0&&safe(s,c)){apply(s,"abcd"[i],"f",1);return "abcd"[i]+"f1";}}
  for(i=0;i<8;i++){var a=s.c[i];if(a.length&&safe(s,a[a.length-1])){apply(s,String(i),"f",1);return i+"f1";}}
  return "";
}
function autoAll(s){var out=[],m;while((m=autoOne(s)))out.push(m);return out;}
/* 글자 이동 기록을 처음부터 다시 둬 봄(서버와 같은 검사). 틀린 이동이 있으면 null */
function replay(seed,log){
  var s=deal(seed);
  if(typeof log!=="string"||log.length%3)return null;
  for(var i=0;i<log.length;i+=3){if(!apply(s,log[i],log[i+1],parseInt(log[i+2],36)))return null;}
  return s;
}
/* 빈칸 하나 고르기 */
function freeCell(s){for(var i=0;i<4;i++)if(s.x[i]<0)return "abcd"[i];return null;}
/* 카드 하나(또는 그 위 묶음)를 누르면 갈 만한 곳: 올리기 > 이어 붙이기 > 빈 줄 > 빈칸 */
function best(s,fr,n){
  if(n===1&&check(s,fr,"f",1))return "f";
  var i,empty=null;
  for(i=0;i<8;i++){var t=String(i);if(t===fr)continue;if(s.c[i].length){if(check(s,fr,t,n))return t;}else if(empty==null&&check(s,fr,t,n))empty=t;}
  var F=fromIdx(fr);
  if(empty!=null&&!(F.col!=null&&s.c[F.col].length===n))return empty;
  if(n===1&&F.cell==null){var fc=freeCell(s);if(fc)return fc;}
  return null;
}
/* ───── 봇이 쓰는 풀이 찾기(좋아 보이는 판부터 넓혀 가는 탐색) ───── */
function key(s){var cs=s.c.map(function(a){return a.join(",");}).sort().join("|");return cs+"/"+s.x.slice().sort(function(a,b){return a-b;}).join(",")+"/"+s.f.join(",");}
function score(s){
  var h=(52-home(s))*6,i,j;
  for(var u=0;u<4;u++){var need=s.f[u]*4+u;if(s.f[u]>=13)continue;
    for(i=0;i<8;i++){var a=s.c[i];j=a.indexOf(need);if(j>=0){h+=(a.length-1-j)*2;break;}}}
  h+=(4-freeCells(s))*1.5-emptyCols(s,-1)*2.5;
  for(i=0;i<8;i++){var b=s.c[i];h+=(b.length-run(b))*.3;}
  return h;
}
function moves(s){
  var out=[],i,j,n,fr,to;
  for(i=0;i<12;i++){
    fr=i<8?String(i):"abcd"[i-8];
    var len=i<8?s.c[i].length:(s.x[i-8]>=0?1:0);if(!len)continue;
    if(check(s,fr,"f",1))out.push(fr+"f1");
    var mx=i<8?run(s.c[i]):1;
    for(j=0;j<8;j++){to=String(j);if(to===fr)continue;var d=s.c[j];
      if(d.length){var top=d[d.length-1];for(n=1;n<=mx;n++){var b=i<8?s.c[i][s.c[i].length-n]:s.x[i-8];if(rank(top)===rank(b)+1&&red(top)!==red(b)){if(check(s,fr,to,n))out.push(fr+to+n.toString(36));break;}}}
    }
    if(i<8){var e=null;for(j=0;j<8;j++)if(!s.c[j].length){e=String(j);break;}
      if(e!=null&&len>1){for(n=mx;n>=1;n--)if(check(s,fr,e,n)){out.push(fr+e+n.toString(36));if(n>1&&check(s,fr,e,1))out.push(fr+e+"1");break;}}
      var fc=freeCell(s);if(fc)out.push(fr+fc+"1");}
    else{var e2=null;for(j=0;j<8;j++)if(!s.c[j].length){e2=String(j);break;}if(e2!=null)out.push(fr+e2+"1");}
  }
  return out;
}
/* 더 옮길 수 있는 카드가 없음(다 맞춘 판은 빼고). moves 는 쓸모없는 이동(빈칸↔빈칸, 한 장짜리 줄을 빈 줄로)만 빼므로
   moves 가 비면 올리기·이어 붙이기·빈칸·빈 줄 어느 것도 안 됨 */
function stuck(s){return home(s)<52&&!moves(s).length;}
/* 작은 우선순위 큐 */
function Heap(){this.a=[];}
Heap.prototype.push=function(p,v){var a=this.a;a.push([p,v]);var i=a.length-1;while(i){var q=(i-1)>>1;if(a[q][0]<=a[i][0])break;var t=a[q];a[q]=a[i];a[i]=t;i=q;}};
Heap.prototype.pop=function(){var a=this.a,top=a[0],last=a.pop();if(a.length){a[0]=last;var i=0;for(;;){var l=i*2+1,r=l+1,m=i;if(l<a.length&&a[l][0]<a[m][0])m=l;if(r<a.length&&a[r][0]<a[m][0])m=r;if(m===i)break;var t=a[m];a[m]=a[i];a[i]=t;i=m;}}return top[1];};
Heap.prototype.size=function(){return this.a.length;};
/* 풀이 찾기. 나누어 돌리도록 step(n) 을 부르면 n 개씩 넓혀 보고, 끝나면 done=true, log=이동 글자(저절로 올리기 포함).
   다 못 풀면 가장 많이 올린 데까지의 길을 줍니다 */
function Solver(seed,limit,start){   /* start: 지금 판에서부터 찾기(힌트). 없으면 배분 번호의 처음 판(봇) */
  var s0=start?clone(start):deal(seed),a0=autoAll(s0).join("");
  this.limit=limit||150000;this.n=0;this.done=false;this.log=null;this.solved=false;
  this.seen=new Map();this.q=new Heap();
  var root={s:s0,m:a0,p:null,g:0};
  this.best=root;this.bh=home(s0);
  this.seen.set(key(s0),1);this.q.push(score(s0),root);
}
/* 길: 첫 칸은 처음 저절로 올린 것, 그 뒤 칸마다 "한 수 + 저절로 올린 것" (봇은 한 칸씩 둠) */
Solver.prototype.path=function(nd){var out=[];while(nd){out.push(nd.m);nd=nd.p;}out.reverse();this.steps=out;return out.join("");};
Solver.prototype.step=function(k){
  if(this.done)return true;
  while(k-->0){
    if(!this.q.size()||this.n>=this.limit){this.done=true;this.log=this.path(this.best);return true;}
    var nd=this.q.pop();this.n++;
    var ms=moves(nd.s);
    for(var i=0;i<ms.length;i++){
      var m=ms[i],s=clone(nd.s);apply(s,m[0],m[1],parseInt(m[2],36));
      var au=autoAll(s).join(""),kk=key(s);if(this.seen.has(kk))continue;this.seen.set(kk,1);
      var ch={s:s,m:m+au,p:nd,g:nd.g+1},h=home(s);
      if(h===52){this.done=true;this.solved=true;this.log=this.path(ch);return true;}
      if(h>this.bh){this.bh=h;this.best=ch;}
      this.q.push(score(s)+ch.g*.35,ch);
    }
  }
  return false;
};
function solve(seed,limit){var v=new Solver(seed,limit);while(!v.step(5000));return {log:v.log,solved:v.solved,nodes:v.n};}
/* 배분 번호 고르기: 1~32000 중 11982 빼고 */
function pickSeed(){var b=new Uint32Array(1),n;do{try{crypto.getRandomValues(b);n=b[0]%32000+1;}catch(e){n=1+Math.floor(Math.random()*32000);}}while(n===11982);return n;}
/* 순위: 다 맞춘 사람 먼저(빠른 순, 같은 시간이면 이동 적은 순) → 못 맞춘 사람은 올린 카드 많은 순(같으면 같은 등수).
   r = [{home,clr,ms,mv}] → 같은 길이의 등수 배열 */
function cmp(a,b){
  if(!!a.clr!==!!b.clr)return a.clr?-1:1;
  if(a.clr&&a.ms!==b.ms)return a.ms-b.ms;
  if(!a.clr)return b.home-a.home;
  return (a.mv||0)-(b.mv||0);
}
function ranks(r){return r.map(function(a){var k=1;r.forEach(function(b){if(cmp(b,a)<0)k++;});return k;});}
/* 점수(순위표용): 올린 카드 10점씩, 다 맞추면 100점과 시간 제한에서 남긴 초.
   시간제한 없음(limMs 0): 다 맞추면 100점 + 빠르기 점수(1시간에서 남긴 초 ÷ 4, 최대 900점). 점수 순서 = 등수 순서(같은 점수면 빠른 사람이 앞) */
function points(a,limMs){
  if(!limMs) return a.home*10+(a.clr?100+Math.max(0,Math.floor((3600000-a.ms)/4000)):0);
  return a.home*10+(a.clr?100+Math.max(0,Math.floor((limMs-a.ms)/1000)):0);
}
function name(c){return RK[rank(c)]+SU[suit(c)];}
root.FC={deal:deal,clone:clone,home:home,cap:cap,run:run,check:check,apply:apply,safe:safe,autoOne:autoOne,autoAll:autoAll,replay:replay,best:best,freeCell:freeCell,
  moves:moves,stuck:stuck,Solver:Solver,solve:solve,pickSeed:pickSeed,ranks:ranks,cmp:cmp,points:points,rank:rank,suit:suit,red:red,name:name,RK:RK,SU:SU,SUL:SUL,emptyCols:emptyCols,freeCells:freeCells};
})(typeof window!=="undefined"?window:globalThis);
