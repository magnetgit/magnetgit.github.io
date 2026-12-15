/* 스파이더 규칙. 화면·방과 상관없는 순수 규칙이라 방장·손님·봇·시험이 같이 씁니다(서버 SQL 도 같은 규칙).
   - 카드 104장(두 벌). 카드 번호 c(0~103): 숫자 = c%13 (0=A … 12=K), 묶음 = c/13 (0~7). 무늬는 무늬 수(1·2·4)에 따라 묶음에서 정함
     1무늬: 모두 ♠ / 2무늬: ♠♥ 번갈아 / 4무늬: ♣◆♥♠ 차례로. 무늬 번호 0=♣ 1=◆ 2=♥ 3=♠ (◆♥ 빨강)
   - 배분: 배분 번호(1~32000)로 섞음. 같은 번호·같은 무늬 수면 모두 같은 판. 앞 54장을 10줄에(왼쪽 4줄 6장, 나머지 5장), 맨 위만 앞면. 나머지 50장은 더미(10장씩 5번)
   - 판 s = {c:[10줄, 아래→위], d:[줄마다 뒷면 장수], k:[더미, 앞에서부터 나눔], r:[완성한 줄의 K 카드 번호], ns:무늬 수}
   - 옮기기: 줄 맨 위 카드(또는 같은 무늬로 하나씩 작아지는 묶음)를 숫자가 하나 큰 카드 위(무늬 상관없음)나 빈 줄로.
     K 부터 A 까지 같은 무늬 13장이 이어지면 저절로 빠짐(완성 줄). 뒷면 카드가 맨 위에 오면 저절로 뒤집힘
   - 더미 나누기: 빈 줄이 없을 때만, 줄마다 한 장씩
   - 이동 한 번 = 글자 셋: 어디서(0~9) · 어디로(0~9) · 몇 장(1~d, 36진수). 더미 나누기는 "s00" */
(function(root){
"use strict";
var RK="A23456789TJQK",SU=["♣","◆","♥","♠"],NC=10,DOWN0=44;
var SUITS={1:[3,3,3,3,3,3,3,3],2:[3,2,3,2,3,2,3,2],4:[0,1,2,3,0,1,2,3]};
function rank(c){return c%13;}
function suit(c,ns){return SUITS[ns][(c/13)|0];}
function red(c,ns){var s=suit(c,ns);return s===1||s===2;}
function okNs(ns){return ns===1||ns===2||ns===4;}
/* 배분 번호 → 판 */
function deal(seed,ns){
  var st=seed>>>0,cards=[],i,j,t;
  for(i=0;i<104;i++)cards.push(103-i);
  for(i=0;i<104;i++){
    st=(st*214013+2531011)%2147483648;
    j=103-((st>>>16)%(104-i));
    t=cards[i];cards[i]=cards[j];cards[j]=t;
  }
  var c=[],d=[];for(i=0;i<NC;i++){c.push([]);d.push(0);}
  for(i=0;i<54;i++)c[i%NC].push(cards[i]);
  for(i=0;i<NC;i++)d[i]=c[i].length-1;
  return {c:c,d:d,k:cards.slice(54),r:[],ns:ns};
}
function clone(s){return {c:s.c.map(function(a){return a.slice();}),d:s.d.slice(),k:s.k.slice(),r:s.r.slice(),ns:s.ns};}
function runs(s){return s.r.length;}
/* 뒤집은 장수(처음 뒷면 44장 중) */
function up(s){var n=DOWN0;for(var i=0;i<NC;i++)n-=s.d[i];return n;}
function deals(s){return s.k.length/10;}
function emptyCols(s){var n=0;for(var i=0;i<NC;i++)if(!s.c[i].length)n++;return n;}
/* 줄 맨 위에서 같은 무늬로 하나씩 작아지는(앞면) 장수 = 한 번에 옮길 수 있는 장수 */
function run(s,i){
  var a=s.c[i],n=a.length,face=n-s.d[i];if(!n)return 0;var k=1;
  while(k<face){var lo=a[n-k],hi=a[n-k-1];if(rank(hi)===rank(lo)+1&&suit(hi,s.ns)===suit(lo,s.ns))k++;else break;}
  return k;
}
function col(ch){return ch>="0"&&ch<="9"?+ch:-1;}
/* 옮길 수 있는지 */
function check(s,fr,to,n){
  var F=col(fr),T=col(to);
  if(F<0||T<0||F===T||!(n>=1&&n<=13))return false;
  var a=s.c[F];if(n>run(s,F))return false;
  var b=a[a.length-n],d=s.c[T];
  if(d.length&&rank(d[d.length-1])!==rank(b)+1)return false;
  return true;
}
function canDeal(s){return s.k.length>=10&&emptyCols(s)===0;}
/* 맨 위를 정리: 뒷면만 남았으면 한 장 뒤집고, K~A 같은 무늬 13장이 이어졌으면 빼냄. 일어난 일을 돌려줌(f=뒤집음, x=완성) */
function settle(s,i){
  var a=s.c[i],ev="";
  if(a.length>=13&&a.length-s.d[i]>=13){
    var top=a[a.length-1];
    if(rank(top)===0&&run(s,i)>=13){var k=a[a.length-13];s.r.push(k);a.length-=13;ev+="x";}
  }
  if(a.length&&s.d[i]>=a.length){s.d[i]=a.length-1;ev+="f";}
  return ev;
}
/* 한 수 두기. 틀리면 null, 맞으면 일어난 일 글자(빈 글자일 수도) */
function apply(s,fr,to,n){
  if(fr==="s"){
    if(to!=="0"||n!==0||!canDeal(s))return null;
    var ev="",i;
    for(i=0;i<NC;i++)s.c[i].push(s.k[i]);
    s.k=s.k.slice(10);
    for(i=0;i<NC;i++)ev+=settle(s,i);
    return "s"+ev;
  }
  if(!check(s,fr,to,n))return null;
  var F=+fr,T=+to,a=s.c[F],mv=a.splice(a.length-n,n);
  Array.prototype.push.apply(s.c[T],mv);
  return settle(s,T)+settle(s,F);
}
function step(s,m){return apply(s,m[0],m[1],m[0]==="s"?0:parseInt(m[2],36));}
var RE=/^([0-9][0-9][1-9a-d]|s00)*$/;
/* 글자 이동 기록을 처음부터 다시 둬 봄(서버와 같은 검사). 틀린 이동이 있으면 null */
function replay(seed,ns,log){
  if(!okNs(ns)||typeof log!=="string"||log.length%3||!RE.test(log))return null;
  var s=deal(seed,ns);
  for(var i=0;i<log.length;i+=3){if(step(s,log.substr(i,3))===null)return null;}
  return s;
}
/* 카드 묶음을 누르면 갈 만한 곳: 같은 무늬로 이어 붙이기 > 숫자만 맞는 곳(그 아래가 더 길게 이어지는 곳) > 빈 줄 */
function best(s,fr,n){
  var F=+fr,a=s.c[F],b=a[a.length-n],i,same=null,any=null,anyL=-1,empty=null;
  for(i=0;i<NC;i++){if(i===F)continue;var d=s.c[i];
    if(!d.length){if(empty==null)empty=String(i);continue;}
    var t=d[d.length-1];if(rank(t)!==rank(b)+1)continue;
    if(suit(t,s.ns)===suit(b,s.ns)){if(same==null)same=String(i);}
    else{var L=run(s,i);if(L>anyL){anyL=L;any=String(i);}}}
  if(same!=null)return same;
  /* 이미 같은 무늬 위에 앉은 묶음을 다른 무늬 위로 옮기는 것은 나빠지기만 하므로 고르지 않음 */
  var under=a.length-n-1,onGood=under>=0&&under>=s.d[F]&&rank(a[under])===rank(b)+1&&suit(a[under],s.ns)===suit(b,s.ns);
  if(any!=null&&!onGood)return any;
  if(empty!=null&&n<a.length)return empty;
  if(any!=null)return any;
  return null;
}

/* ───── 봇이 쓰는 풀이 찾기(좋아 보이는 판부터 넓혀 가는 탐색). 봇은 뒷면도 다 아는 셈이라 강합니다 ───── */
function key(s){var a=[],ns=s.ns;for(var i=0;i<NC;i++){var c=s.c[i],t=s.d[i]+":";for(var j=s.d[i];j<c.length;j++)t+=(rank(c[j])*4+suit(c[j],ns)).toString(36)+".";if(s.d[i])t+=c[s.d[i]-1];a.push(t);}a.sort();return a.join("|")+"/"+s.k.length+"/"+s.r.length;}
/* 작을수록 좋음 */
var W={run:400,down:14,same:9,rank:3,brk:6,empty:26,stock:1.2,g:.6,upc:1.5};
function score(s){
  var h=-s.r.length*W.run,i,j,ns=s.ns;
  for(i=0;i<NC;i++){
    var a=s.c[i],d=s.d[i];h+=d*W.down;
    if(!a.length){h-=W.empty;continue;}
    for(j=d+1;j<a.length;j++){
      var lo=a[j],hi=a[j-1];
      if(rank(hi)===rank(lo)+1){h-=suit(hi,ns)===suit(lo,ns)?W.same:W.rank;}else h+=W.brk;
    }
    if(d>0)h+=Math.min(a.length-d,6)*W.upc;
  }
  h+=s.k.length*W.stock;
  return h;
}
function moves(s){
  var out=[],i,j,ns=s.ns,emp=-1;
  for(j=0;j<NC;j++)if(!s.c[j].length){emp=j;break;}
  for(i=0;i<NC;i++){
    var a=s.c[i],L=run(s,i);if(!L)continue;
    var n=a.length,bot=a[n-L],under=n-L-1,uFace=under>=s.d[i]&&under>=0;
    /* 묶음 전부를 숫자 맞는 곳으로 */
    for(j=0;j<NC;j++){if(j===i)continue;var d=s.c[j];if(!d.length)continue;var t=d[d.length-1];
      if(rank(t)===rank(bot)+1){
        /* 지금도 숫자 맞는 카드 위에 있고(앞면) 옮겨 갈 곳이 같은 무늬도 아니면 옆으로 옮기는 것뿐이라 뺌 */
        if(uFace&&rank(a[under])===rank(bot)+1&&suit(t,ns)!==suit(bot,ns))continue;
        out.push(String(i)+j+L.toString(36));}
      /* 묶음 일부를 같은 무늬 위로 */
      else if(rank(t)>rank(a[n-1])&&rank(t)<=rank(bot)){var k=rank(t)-rank(a[n-1]);if(k>=1&&k<L&&suit(t,ns)===suit(a[n-k],ns))out.push(String(i)+j+k.toString(36));}
    }
    /* 빈 줄로: 묶음 전부(그 아래에 무엇이 남을 때) */
    if(emp>=0&&emp!==i){if(n>L)out.push(String(i)+emp+L.toString(36));for(var t2=1;t2<L;t2++)out.push(String(i)+emp+t2.toString(36));}
  }
  if(canDeal(s))out.push("s00");
  return out;
}
function Heap(){this.a=[];}
Heap.prototype.push=function(p,v){var a=this.a;a.push([p,v]);var i=a.length-1;while(i){var q=(i-1)>>1;if(a[q][0]<=a[i][0])break;var t=a[q];a[q]=a[i];a[i]=t;i=q;}};
Heap.prototype.pop=function(){var a=this.a,top=a[0],last=a.pop();if(a.length){a[0]=last;var i=0;for(;;){var l=i*2+1,r=l+1,m=i;if(l<a.length&&a[l][0]<a[m][0])m=l;if(r<a.length&&a[r][0]<a[m][0])m=r;if(m===i)break;var t=a[m];a[m]=a[i];a[i]=t;i=m;}}return top[1];};
Heap.prototype.size=function(){return this.a.length;};
/* 나아간 정도(가장 많이 나아간 길을 기억해 두었다가, 다 못 풀면 거기까지 둠) */
function prog(s){return s.r.length*100+up(s);}
/* 풀이 찾기. step(n) 을 부르면 n 개씩 넓혀 보고, 끝나면 done=true, steps=한 칸에 한 수 */
/* 단계별 풀이: 카드 나눠 주기 사이를 한 단계로 보고, 단계마다 좋은 판 몇 개(B)만 남겨 다음 단계로 넘어감 */
function phaseScore(s){return score(s)-(s.k.length?0:emptyCols(s)*40);}
/* opt.P: 단계마다 볼 판 수, opt.B: 단계마다 남길 판 수. step(k) 는 판 k 개만큼 보고 멈춤(화면이 멈추지 않게) */
var LV={1:{P:400,B:1},2:{P:1500,B:2},3:{P:3000,B:3}};
function Solver(seed,ns,opt){
  if(typeof opt==="number")opt=LV[opt];opt=opt||LV[3];this.P=opt.P;this.B=opt.B;
  var s0=deal(seed,ns);this.n=0;this.done=false;this.solved=false;this.steps=null;
  var root={s:s0,m:"",p:null,g:0};
  this.beam=[root];this.bi=0;this.ends=[];this.seenEnd=new Set();this.best=root;this.bp=prog(s0);this.cur=null;
}
Solver.prototype.path=function(nd){var out=[];while(nd&&nd.m){out.push(nd.m);nd=nd.p;}out.reverse();this.steps=out;this.log=out.join("");return out;};
Solver.prototype.note=function(nd){var pg=prog(nd.s);if(pg>this.bp||(pg===this.bp&&nd.g<this.best.g)){this.bp=pg;this.best=nd;}};
Solver.prototype.win=function(nd){this.done=this.solved=true;this.path(nd);};
Solver.prototype.endPhase=function(){
  this.ends.sort(function(a,b){return phaseScore(a.s)-phaseScore(b.s);});
  var nb=[];
  for(var i=0;i<this.ends.length&&nb.length<this.B;i++){var e=this.ends[i];if(!e.s.k.length)continue;
    var s=clone(e.s);step(s,"s00");var ch={s:s,m:"s00",p:e,g:e.g+1};this.note(ch);nb.push(ch);}
  this.ends=[];this.seenEnd=new Set();this.bi=0;
  if(!nb.length){this.done=true;this.path(this.best);return;}
  this.beam=nb;
};
Solver.prototype.step=function(k){
  k=k||1e9;
  while(!this.done&&k>0){
    if(!this.cur){
      if(this.bi>=this.beam.length){this.endPhase();continue;}
      var st=this.beam[this.bi++],q=new Heap(),seen=new Set();seen.add(key(st.s));q.push(phaseScore(st.s),st);
      this.cur={q:q,seen:seen,cnt:0};
    }
    var c=this.cur;
    if(!c.q.size()||c.cnt>=this.P){this.cur=null;continue;}
    var nd=c.q.pop();c.cnt++;this.n++;k--;
    var s0=nd.s;
    if(!s0.k.length||canDeal(s0)){var ek=key(s0);if(!this.seenEnd.has(ek)){this.seenEnd.add(ek);this.ends.push(nd);}}
    var ms=moves(s0);
    for(var i=0;i<ms.length;i++){var m=ms[i];if(m==="s00")continue;var s=clone(s0);if(step(s,m)===null)continue;
      var kk=key(s);if(c.seen.has(kk))continue;c.seen.add(kk);
      var ch={s:s,m:m,p:nd,g:nd.g+1};this.note(ch);
      if(s.r.length===8){this.win(ch);break;}
      c.q.push(phaseScore(s)+ch.g*.2,ch);}
  }
  return this.done;
};
function solve(seed,ns,opt){var v=new Solver(seed,ns,opt);while(!v.step(5000));return {log:v.log,steps:v.steps,solved:v.solved,nodes:v.n};}
function pickSeed(){var b=new Uint32Array(1),n;try{crypto.getRandomValues(b);n=b[0]%32000+1;}catch(e){n=1+Math.floor(Math.random()*32000);}return n;}
/* 순위: 다 맞춘 사람 먼저(빠른 순, 같은 시간이면 이동 적은 순) → 못 맞춘 사람은 완성한 줄이 많은 순, 같으면 뒤집은 카드가 많은 순(그것도 같으면 같은 등수).
   r = [{runs,up,clr,ms,mv}] → 같은 길이의 등수 배열 */
function cmp(a,b){
  if(!!a.clr!==!!b.clr)return a.clr?-1:1;
  if(a.clr){if(a.ms!==b.ms)return a.ms-b.ms;return (a.mv||0)-(b.mv||0);}
  if(a.runs!==b.runs)return b.runs-a.runs;
  return (b.up||0)-(a.up||0);
}
function ranks(r){return r.map(function(a){var k=1;r.forEach(function(b){if(cmp(b,a)<0)k++;});return k;});}
/* 점수(순위표용): 완성한 줄 100점, 뒤집은 카드 5점씩, 다 맞추면 200점과 시간 제한에서 남긴 초 */
function points(a,limMs){return a.runs*100+(a.up||0)*5+(a.clr?200+Math.max(0,Math.floor((limMs-a.ms)/1000)):0);}
function name(c,ns){return RK[rank(c)]+SU[suit(c,ns)];}
root.SP={deal:deal,clone:clone,runs:runs,up:up,deals:deals,run:run,check:check,canDeal:canDeal,apply:apply,step:step,replay:replay,best:best,
  moves:moves,Solver:Solver,solve:solve,pickSeed:pickSeed,ranks:ranks,cmp:cmp,points:points,rank:rank,suit:suit,red:red,name:name,okNs:okNs,emptyCols:emptyCols,
  W:W,LV:LV,RK:RK,SU:SU,NC:NC,DOWN0:DOWN0,score:score,key:key,prog:prog};
})(typeof window!=="undefined"?window:globalThis);
