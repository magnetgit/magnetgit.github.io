/* 클론다이크(솔리테어) 규칙. 화면·방과 상관없는 순수 규칙이라 방장·손님·봇·시험이 같이 씁니다(서버 SQL 도 같은 규칙).
   - 카드 52장. 카드 번호 c(0~51): 숫자 = c%13 (0=A … 12=K), 무늬 = c/13 (0=♣ 1=◆ 2=♥ 3=♠, ◆♥ 빨강)
   - 배분: 배분 번호(1~32000)로 섞음. 같은 번호면 모두 같은 판. 7줄에 1~7장(맨 위만 앞면), 나머지 24장은 더미
   - 판 s = {t:[7줄, 아래→위], d:[줄마다 뒷면 장수], k:[더미, 앞에서부터 뒤집음], w:[버린 더미, 끝이 맨 위], f:[무늬마다 올린 장수], dr:1|3}
   - 옮기기: 줄의 앞면 묶음(또는 버린 더미 맨 위 1장, 올린 칸 맨 위 1장)을 색이 다르고 숫자가 하나 큰 카드 위로. 빈 줄에는 K 로 시작하는 묶음만.
     올리기(A부터 K까지 무늬별로 차례대로)는 한 장씩. 뒷면 카드가 맨 위에 오면 저절로 뒤집힘
   - 더미 뒤집기: 1장(쉬움) 또는 3장씩 버린 더미로. 더미가 비면 버린 더미를 그대로 다시 더미로(횟수 제한 없음)
   - 이동 한 번 = 글자 셋: 어디서(0~6 줄, w 버린 더미, a~d 올린 칸) · 어디로(0~6, a~d) · 몇 장(1~d, 36진수). 더미 뒤집기는 "s00" */
(function(root){
"use strict";
var RK="A23456789TJQK",SU=["♣","◆","♥","♠"],NC=7,DOWN0=21,FD="abcd";
function rank(c){return c%13;}
function suit(c){return (c/13)|0;}
function red(c){var s=suit(c);return s===1||s===2;}
function okDr(d){return d===1||d===3;}
/* 배분 번호 → 판 */
function deal(seed,dr){
  var st=seed>>>0,cards=[],i,j,t,r;
  for(i=0;i<52;i++)cards.push(51-i);
  for(i=0;i<52;i++){
    st=(st*214013+2531011)%2147483648;
    j=51-((st>>>16)%(52-i));
    t=cards[i];cards[i]=cards[j];cards[j]=t;
  }
  var c=[],d=[],n=0;for(i=0;i<NC;i++){c.push([]);d.push(i);}
  for(r=0;r<NC;r++)for(i=r;i<NC;i++)c[i].push(cards[n++]);
  return {t:c,d:d,k:cards.slice(n),w:[],f:[0,0,0,0],dr:dr};
}
function clone(s){return {t:s.t.map(function(a){return a.slice();}),d:s.d.slice(),k:s.k.slice(),w:s.w.slice(),f:s.f.slice(),dr:s.dr};}
function home(s){return s.f[0]+s.f[1]+s.f[2]+s.f[3];}
/* 뒤집은 장수(처음 뒷면 21장 중) */
function up(s){var n=DOWN0;for(var i=0;i<NC;i++)n-=s.d[i];return n;}
function down(s){return DOWN0-up(s);}
function col(ch){return ch>="0"&&ch<="6"?+ch:-1;}
function fnd(ch){return FD.indexOf(ch);}
/* 어디서 집는 카드 묶음(맨 아래 카드 b, 장수 n). 못 집으면 -1 */
function pick(s,fr,n){
  var F=col(fr);
  if(F>=0){var a=s.t[F];if(n<1||n>a.length-s.d[F])return -1;return a[a.length-n];}
  if(n!==1)return -1;
  if(fr==="w")return s.w.length?s.w[s.w.length-1]:-1;
  var u=fnd(fr);if(u>=0&&s.f[u])return u*13+s.f[u]-1;
  return -1;
}
/* 카드 b 를 to 에 놓을 수 있나(n 장 묶음의 맨 아래가 b) */
function fits(s,b,to,n){
  var T=col(to);
  if(T>=0){var d=s.t[T];if(!d.length)return rank(b)===12;var t=d[d.length-1];return rank(t)===rank(b)+1&&red(t)!==red(b);}
  var u=fnd(to);if(u<0||n!==1)return false;
  return suit(b)===u&&s.f[u]===rank(b);
}
function check(s,fr,to,n){
  if(fr===to||!(n>=1&&n<=13))return false;
  if(col(to)<0&&fnd(to)<0)return false;
  if(fnd(fr)>=0&&fnd(to)>=0)return false;
  var b=pick(s,fr,n);if(b<0)return false;
  return fits(s,b,to,n);
}
function canDraw(s){return s.k.length>0||s.w.length>0;}
/* 맨 위 정리: 뒷면만 남았으면 한 장 뒤집음. 뒤집었으면 "f" */
function settle(s,i){var a=s.t[i];if(a.length&&s.d[i]>=a.length){s.d[i]=a.length-1;return "f";}return "";}
/* 한 수 두기. 틀리면 null, 맞으면 일어난 일 글자(f=뒤집음, r=더미 다시 채움, 빈 글자일 수도) */
function apply(s,fr,to,n){
  if(fr==="s"){
    if(to!=="0"||n!==0||!canDraw(s))return null;
    if(!s.k.length){s.k=s.w;s.w=[];return "r";}
    var m=Math.min(s.dr,s.k.length);
    for(var i=0;i<m;i++)s.w.push(s.k[i]);
    s.k=s.k.slice(m);return "";
  }
  if(!check(s,fr,to,n))return null;
  var mv,F=col(fr),T=col(to);
  if(F>=0){var a=s.t[F];mv=a.splice(a.length-n,n);}
  else if(fr==="w")mv=[s.w.pop()];
  else{var u=fnd(fr);mv=[u*13+s.f[u]-1];s.f[u]--;}
  if(T>=0)Array.prototype.push.apply(s.t[T],mv);
  else s.f[fnd(to)]++;
  return F>=0?settle(s,F):"";
}
function step(s,m){return apply(s,m[0],m[1],m[0]==="s"?0:parseInt(m[2],36));}
var RE=/^([0-6wabcd][0-6abcd][1-9a-d]|s00)*$/;
/* 글자 이동 기록을 처음부터 다시 둬 봄(서버와 같은 검사). 틀린 이동이 있으면 null */
function replay(seed,dr,log){
  if(!okDr(dr)||typeof log!=="string"||log.length%3||!RE.test(log))return null;
  var s=deal(seed,dr);
  for(var i=0;i<log.length;i+=3){if(step(s,log.substr(i,3))===null)return null;}
  return s;
}
/* 카드(묶음)를 톡 누르면 갈 곳: 한 장이면 올리기 먼저 → 숫자 맞는 줄 → (K 묶음이면) 빈 줄. 올린 칸 카드는 줄로만 */
function best(s,fr,n){
  var b=pick(s,fr,n),i;if(b<0)return null;
  if(n===1&&fnd(fr)<0&&fits(s,b,FD[suit(b)],1))return FD[suit(b)];
  var F=col(fr),empty=null;
  for(i=0;i<NC;i++){if(i===F)continue;var d=s.t[i];
    if(!d.length){if(empty==null)empty=String(i);continue;}
    if(fits(s,b,String(i),n))return String(i);}
  /* 빈 줄로: 이미 줄 맨 아래에 있는 K 를 옆 빈 줄로 옮기는 것은 쓸모없음 */
  if(empty!=null&&rank(b)===12&&!(F>=0&&s.t[F].length===n))return empty;
  return null;
}
/* 뒷면이 없고 더미도 비었으면 남은 카드를 다 올릴 수 있음(자동 완성) */
function canAuto(s){return down(s)===0&&!s.k.length&&!s.w.length&&home(s)<52;}
/* 자동 완성에서 다음에 올릴 한 수(가장 작은 숫자부터). 없으면 null */
function autoStep(s){
  var bestM=null,br=99,i;
  for(i=0;i<NC;i++){var a=s.t[i];if(!a.length)continue;var c=a[a.length-1];if(rank(c)<br&&fits(s,c,FD[suit(c)],1)){br=rank(c);bestM=String(i)+FD[suit(c)]+"1";}}
  if(s.w.length){var w=s.w[s.w.length-1];if(rank(w)<br&&fits(s,w,FD[suit(w)],1))bestM="w"+FD[suit(w)]+"1";}
  return bestM;
}

/* ───── 봇이 쓰는 풀이 찾기(좋아 보이는 판부터 넓혀 가는 탐색). 봇은 뒷면도 다 아는 셈이라 강합니다 ───── */
function key(s){var a=[];for(var i=0;i<NC;i++)a.push(s.d[i]+":"+s.t[i].join("."));a.sort();return a.join("|")+"/"+s.k.join(".")+"/"+s.w.join(".")+"/"+s.f.join(".");}
/* 작을수록 좋음 */
var W={home:30,down:22,stock:1,g:.25,emptyK:6};
function score(s){
  var h=-home(s)*W.home,i;
  for(i=0;i<NC;i++){h+=s.d[i]*W.down;if(s.d[i]){/* 뒷면 위에 앞면이 많이 쌓이면 꺼내기 어려움 */h+=(s.t[i].length-s.d[i]-1)*1.5;}}
  h+=(s.k.length+s.w.length)*W.stock;
  return h;
}
/* 쓸 만한 수만 모음(같은 판을 빙빙 도는 수는 뺌) */
function moves(s){
  var out=[],i,j,a,L,b;
  /* 올리기 */
  for(i=0;i<NC;i++){a=s.t[i];if(a.length){b=a[a.length-1];if(fits(s,b,FD[suit(b)],1))out.push(String(i)+FD[suit(b)]+"1");}}
  if(s.w.length){b=s.w[s.w.length-1];if(fits(s,b,FD[suit(b)],1))out.push("w"+FD[suit(b)]+"1");}
  /* 줄 → 줄 */
  for(i=0;i<NC;i++){a=s.t[i];L=a.length-s.d[i];if(!L)continue;
    for(var n=L;n>=1;n--){b=a[a.length-n];
      /* 묶음 전부: 뒷면을 열거나(또는 줄을 비우는데 K 가 아닌 것) */
      var whole=n===L,useful=whole?(s.d[i]>0||rank(b)!==12):false;
      /* 일부: 그 아래 카드를 올릴 수 있게 될 때만 */
      if(!whole){var u=a[a.length-n-1];useful=fits(s,u,FD[suit(u)],1);}
      if(!useful)continue;
      for(j=0;j<NC;j++){if(j===i)continue;
        if(!s.t[j].length){if(rank(b)===12&&(s.d[i]>0||!whole))out.push(String(i)+j+n.toString(36));}
        else if(fits(s,b,String(j),n))out.push(String(i)+j+n.toString(36));}
    }
  }
  /* 버린 더미 → 줄 */
  if(s.w.length){b=s.w[s.w.length-1];var e=false;for(j=0;j<NC;j++){if(!s.t[j].length){if(rank(b)===12&&!e){e=true;out.push("w"+j+"1");}}else if(fits(s,b,String(j),1))out.push("w"+j+"1");}}
  /* 올린 칸 → 줄(줄의 카드를 받아 주려고 잠깐 내림): 숫자 하나 작은 앞면 카드가 그 줄 밖에서 기다릴 때만 */
  for(var u2=0;u2<4;u2++){if(s.f[u2]<3)continue;b=u2*13+s.f[u2]-1;
    for(j=0;j<NC;j++){var d=s.t[j];if(d.length&&fits(s,b,String(j),1)){out.push(FD[u2]+j+"1");break;}}}
  if(canDraw(s))out.push("s00");
  return out;
}
function Heap(){this.a=[];}
Heap.prototype.push=function(p,v){var a=this.a;a.push([p,v]);var i=a.length-1;while(i){var q=(i-1)>>1;if(a[q][0]<=a[i][0])break;var t=a[q];a[q]=a[i];a[i]=t;i=q;}};
Heap.prototype.pop=function(){var a=this.a,top=a[0],last=a.pop();if(a.length){a[0]=last;var i=0;for(;;){var l=i*2+1,r=l+1,m=i;if(l<a.length&&a[l][0]<a[m][0])m=l;if(r<a.length&&a[r][0]<a[m][0])m=r;if(m===i)break;var t=a[m];a[m]=a[i];a[i]=t;i=m;}}return top[1];};
Heap.prototype.size=function(){return this.a.length;};
/* 나아간 정도(가장 많이 나아간 길을 기억해 두었다가, 다 못 풀면 거기까지 둠) */
function prog(s){return home(s)*100+up(s);}
/* 수준별 찾아볼 판 수 */
var LV={1:{P:3000},2:{P:12000},3:{P:40000}};
/* 풀이 찾기. step(k) 를 부르면 판 k 개만큼 보고 멈춤(화면이 멈추지 않게). 끝나면 done=true, steps=한 칸에 한 수 */
function Solver(seed,dr,opt){
  if(typeof opt==="number")opt=LV[opt];opt=opt||LV[3];this.P=opt.P;
  var s0=deal(seed,dr);this.n=0;this.done=false;this.solved=false;this.steps=null;
  var root={s:s0,m:"",p:null,g:0};
  this.q=new Heap();this.seen=new Set();this.seen.add(key(s0));this.q.push(score(s0),root);this.best=root;this.bp=prog(s0);
}
Solver.prototype.path=function(nd){var out=[];while(nd&&nd.m){out.push(nd.m);nd=nd.p;}out.reverse();this.steps=out;this.log=out.join("");return out;};
Solver.prototype.note=function(nd){var pg=prog(nd.s);if(pg>this.bp||(pg===this.bp&&nd.g<this.best.g)){this.bp=pg;this.best=nd;}};
Solver.prototype.step=function(k){
  k=k||1e9;
  while(!this.done&&k>0){
    if(!this.q.size()||this.n>=this.P){this.done=true;this.path(this.best);break;}
    var nd=this.q.pop();this.n++;k--;
    var s0=nd.s;
    /* 뒷면이 다 열리고 더미가 비면 나머지는 저절로 올라감 */
    if(down(s0)===0&&!s0.k.length&&!s0.w.length){var s=clone(s0),cur=nd,m;while((m=autoStep(s))){step(s,m);cur={s:clone(s),m:m,p:cur,g:cur.g+1};}
      if(home(s)===52){this.note(cur);this.done=this.solved=true;this.path(cur);break;}}
    var ms=moves(s0);
    for(var i=0;i<ms.length;i++){var mm=ms[i],s2=clone(s0);if(step(s2,mm)===null)continue;
      var kk=key(s2);if(this.seen.has(kk))continue;this.seen.add(kk);
      var ch={s:s2,m:mm,p:nd,g:nd.g+1};this.note(ch);
      if(home(s2)===52){this.done=this.solved=true;this.path(ch);break;}
      this.q.push(score(s2)+ch.g*W.g,ch);}
  }
  return this.done;
};
function solve(seed,dr,opt){var v=new Solver(seed,dr,opt);while(!v.step(5000));return {log:v.log,steps:v.steps,solved:v.solved,nodes:v.n};}
function pickSeed(){var b=new Uint32Array(1),n;try{crypto.getRandomValues(b);n=b[0]%32000+1;}catch(e){n=1+Math.floor(Math.random()*32000);}return n;}
/* 순위: 다 맞춘 사람 먼저(빠른 순, 같은 시간이면 이동 적은 순) → 못 맞춘 사람은 올린 카드가 많은 순, 같으면 뒤집은 카드가 많은 순(그것도 같으면 같은 등수).
   r = [{home,up,clr,ms,mv}] → 같은 길이의 등수 배열 */
function cmp(a,b){
  if(!!a.clr!==!!b.clr)return a.clr?-1:1;
  if(a.clr){if(a.ms!==b.ms)return a.ms-b.ms;return (a.mv||0)-(b.mv||0);}
  if(a.home!==b.home)return b.home-a.home;
  return (b.up||0)-(a.up||0);
}
function ranks(r){return r.map(function(a){var k=1;r.forEach(function(b){if(cmp(b,a)<0)k++;});return k;});}
/* 점수(순위표용): 올린 카드 10점, 뒤집은 카드 5점씩, 다 맞추면 200점과 시간 제한에서 남긴 초 */
function points(a,limMs){return a.home*10+(a.up||0)*5+(a.clr?200+Math.max(0,Math.floor((limMs-a.ms)/1000)):0);}
function name(c){return RK[rank(c)]+SU[suit(c)];}
root.KL={deal:deal,clone:clone,home:home,up:up,down:down,pick:pick,fits:fits,check:check,canDraw:canDraw,apply:apply,step:step,replay:replay,best:best,canAuto:canAuto,autoStep:autoStep,
  moves:moves,Solver:Solver,solve:solve,pickSeed:pickSeed,ranks:ranks,cmp:cmp,points:points,rank:rank,suit:suit,red:red,name:name,okDr:okDr,
  W:W,LV:LV,RK:RK,SU:SU,NC:NC,FD:FD,DOWN0:DOWN0,score:score,key:key,prog:prog};
})(typeof window!=="undefined"?window:globalThis);
