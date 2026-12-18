/* 지뢰찾기 대전 규칙. 화면·방과 상관없는 순수 규칙이라 방장·손님·봇·시험이 같이 씁니다(서버 SQL 도 같은 규칙).
   - 판 크기(단계): 1 = 9×9 지뢰 10, 2 = 16×16 지뢰 40, 3 = 30×16 지뢰 99. 칸 번호 i = 줄(y)×가로(w) + 칸(x)
   - 배분: 배분 번호(1~32000)와 단계로 지뢰 자리를 정함. 같은 번호·같은 단계면 모두 같은 판.
     가운데 칸(시작 칸)과 그 둘레 8칸에는 지뢰가 없고, 시작 칸은 처음부터 열려 있음(그래서 모두 같은 곳에서 시작)
   - 열기: 닫힌 칸을 엶. 숫자 0 이면 이어진 0 칸과 그 둘레를 저절로 엶. 지뢰를 열면 "밟음"(벌칙 10초, 판은 계속)
   - 다 맞춤 = 지뢰가 아닌 칸을 모두 엶. 깃발은 내 화면에만 있는 표시라 기록에 들어가지 않음
   - 이동 한 번 = 연 칸 번호를 36진수 두 글자로(00~d3). 이미 열린 칸을 다시 열면 틀린 기록 */
(function(root){
"use strict";
var LV={1:{w:9,h:9,m:10},2:{w:16,h:16,m:40},3:{w:30,h:16,m:99},
  /* 차례 모드(한 판을 돌아가며 한 칸씩) 판: 조금 작고 지뢰가 촘촘함 */
  11:{w:9,h:9,m:18},12:{w:12,h:12,m:34},13:{w:16,h:16,m:60}};
var PEN=10000;   /* 지뢰 한 번 밟을 때 더하는 시간(ms) */
function okLv(l){return l===1||l===2||l===3;}
function size(lv){var d=LV[lv];return d.w*d.h;}
function startCell(lv){var d=LV[lv];return Math.floor(d.h/2)*d.w+Math.floor(d.w/2);}
function nbrs(lv,i){
  var d=LV[lv],x=i%d.w,y=(i/d.w)|0,out=[];
  for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;var X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<d.w&&Y<d.h)out.push(Y*d.w+X);}
  return out;
}
/* 배분 번호 → 지뢰 자리. 시작 칸 둘레 3×3 을 뺀 칸들을 번호 순으로 늘어놓고, 앞에서부터 m 번 섞어 앞 m 칸이 지뢰 */
function mines(seed,lv){
  var d=LV[lv],N=d.w*d.h,sc=startCell(lv),sx=sc%d.w,sy=(sc/d.w)|0,a=[],i,j,t,st=seed>>>0;
  for(i=0;i<N;i++){var x=i%d.w,y=(i/d.w)|0;if(Math.abs(x-sx)<=1&&Math.abs(y-sy)<=1)continue;a.push(i);}
  var n=a.length,mine=new Uint8Array(N);
  for(i=0;i<d.m;i++){
    st=(st*214013+2531011)%2147483648;
    j=i+((st>>>16)%(n-i));
    t=a[i];a[i]=a[j];a[j]=t;mine[a[i]]=1;
  }
  return mine;
}
/* 판 s = {lv,w,h,m,mine,num,o(0 닫힘·1 열림·2 밟은 지뢰),op(연 칸 수, 지뢰 아닌 칸),bm(밟은 수),safe} */
function deal(seed,lv){
  var d=LV[lv],N=d.w*d.h,mine=mines(seed,lv),num=new Uint8Array(N),i;
  for(i=0;i<N;i++){if(mine[i])continue;var c=0,nb=nbrs(lv,i);for(var k=0;k<nb.length;k++)c+=mine[nb[k]];num[i]=c;}
  var s={lv:lv,w:d.w,h:d.h,m:d.m,mine:mine,num:num,o:new Uint8Array(N),op:0,bm:0,safe:N-d.m,seed:seed};
  open(s,startCell(lv));
  return s;
}
function clone(s){return {lv:s.lv,w:s.w,h:s.h,m:s.m,mine:s.mine,num:s.num,o:s.o.slice(),op:s.op,bm:s.bm,safe:s.safe,seed:s.seed};}
/* 한 칸 열기. 틀리면(범위 밖·이미 열림) null, 지뢰면 "b", 아니면 열린 칸 수 */
function open(s,i){
  var N=s.w*s.h;
  if(!(i>=0&&i<N)||s.o[i]) return null;
  if(s.mine[i]){s.o[i]=2;s.bm++;return "b";}
  var st=[i],n=0;s.o[i]=1;
  while(st.length){
    var c=st.pop();n++;
    if(s.num[c]===0){var nb=nbrs(s.lv,c);for(var k=0;k<nb.length;k++){var q=nb[k];if(!s.o[q]&&!s.mine[q]){s.o[q]=1;st.push(q);}}}
  }
  s.op+=n;return n;
}
function clr(s){return s.op===s.safe;}
function enc(i){return ("0"+i.toString(36)).slice(-2);}
function dec(t){return parseInt(t,36);}
var RE=/^([0-9a-z]{2})*$/;
/* 글자 기록을 처음부터 다시 둬 봄(서버와 같은 검사). 틀린 칸이 있으면 null. 다 맞춘 뒤의 이동도 틀림 */
function replay(seed,lv,log){
  if(!okLv(lv)||typeof log!=="string"||log.length%2||log.length>2*size(lv)||!RE.test(log)) return null;
  var s=deal(seed,lv);
  for(var k=0;k<log.length;k+=2){if(clr(s)) return null;if(open(s,dec(log.substr(k,2)))===null) return null;}
  return s;
}
/* 숫자 칸을 눌렀을 때(둘레 깃발 수가 숫자와 같으면) 열 칸들. flags = 내 화면의 깃발(Uint8Array) */
function chord(s,i,flags){
  if(s.o[i]!==1||!s.num[i]) return [];
  var nb=nbrs(s.lv,i),f=0,out=[];
  for(var k=0;k<nb.length;k++){var q=nb[k];if(s.o[q]===2||(!s.o[q]&&flags&&flags[q]))f++;}
  if(f!==s.num[i]) return [];
  for(k=0;k<nb.length;k++){q=nb[k];if(!s.o[q]&&!(flags&&flags[q]))out.push(q);}
  return out;
}

/* ───── 생각으로만 푸는 풀이(봇·판 고르기). 지뢰 자리를 모르는 척하고 열린 숫자만으로 확실한 칸을 찾음 ─────
   규칙: (1) 숫자 = 둘레 아는 지뢰 → 나머지 닫힌 칸은 안전, 숫자 - 아는 지뢰 = 닫힌 칸 수 → 모두 지뢰
         (2) 두 숫자의 닫힌 칸이 겹치면(한쪽이 다른 쪽에 들어 있으면) 남는 칸끼리 셈
         (3) 남은 지뢰 수 = 남은 닫힌 칸 수 → 모두 지뢰, 남은 지뢰 0 → 모두 안전 */
function Solver(seed,lv){
  this.s=deal(seed,lv);this.km=new Uint8Array(this.s.w*this.s.h);this.steps=[];this.stuck=false;
}
Solver.prototype.cons=function(){
  var s=this.s,km=this.km,N=s.w*s.h,out=[];
  for(var i=0;i<N;i++){
    if(s.o[i]!==1||!s.num[i]) continue;
    var nb=nbrs(s.lv,i),u=[],r=s.num[i];
    for(var k=0;k<nb.length;k++){var q=nb[k];if(s.o[q]===2||km[q])r--;else if(!s.o[q])u.push(q);}
    if(u.length) out.push({u:u,r:r});
  }
  return out;
};
/* 확실한 칸을 한 번 찾아 둠: 안전한 칸 목록을 돌려주고(지뢰는 km 에 적음). 못 찾으면 빈 목록 */
Solver.prototype.find=function(){
  var s=this.s,km=this.km,safe={},any=false,C,i,j,k;
  for(var pass=0;pass<4;pass++){
    C=this.cons();var found=false;
    for(i=0;i<C.length;i++){var c=C[i];
      if(c.r===0){c.u.forEach(function(q){safe[q]=1;});found=true;}
      else if(c.r===c.u.length){c.u.forEach(function(q){km[q]=1;});found=true;}
    }
    if(Object.keys(safe).length) break;
    if(found) continue;
    /* 겹치는 두 숫자 */
    var by={};C.forEach(function(c,ci){c.u.forEach(function(q){(by[q]=by[q]||[]).push(ci);});});
    for(i=0;i<C.length&&!found;i++){
      var A=C[i],seen={};
      for(j=0;j<A.u.length;j++){var lst=by[A.u[j]];for(k=0;k<lst.length;k++){var bi=lst[k];if(bi===i||seen[bi])continue;seen[bi]=1;
        var B=C[bi],inB=true;for(var t=0;t<A.u.length;t++)if(B.u.indexOf(A.u[t])<0){inB=false;break;}
        if(!inB) continue;
        var rest=B.u.filter(function(q){return A.u.indexOf(q)<0;});if(!rest.length) continue;
        var dr=B.r-A.r;
        if(dr===0){rest.forEach(function(q){safe[q]=1;});found=true;}
        else if(dr===rest.length){rest.forEach(function(q){km[q]=1;});found=true;}
      }}
    }
    if(Object.keys(safe).length) break;
    if(found) continue;
    /* 남은 지뢰 수로 */
    var N=s.w*s.h,unk=[],left=s.m;
    for(i=0;i<N;i++){if(s.o[i]===2||km[i])left--;else if(!s.o[i])unk.push(i);}
    if(unk.length&&left===0){unk.forEach(function(q){safe[q]=1;});}
    else if(unk.length&&left===unk.length){unk.forEach(function(q){km[q]=1;});}
    break;
  }
  for(i in safe){any=true;break;}
  return any?Object.keys(safe).map(Number).filter(function(q){return !s.o[q];}):[];
};
/* 끝까지 생각으로 풂. steps = 차례대로 연 칸. 막히면 stuck=true 로 멈춤 */
Solver.prototype.run=function(){
  var s=this.s,guard=0;
  while(!clr(s)&&guard++<5000){
    var sf=this.find();if(!sf.length){this.stuck=true;break;}
    for(var k=0;k<sf.length;k++){if(s.o[sf[k]])continue;open(s,sf[k]);this.steps.push(sf[k]);}
  }
  return clr(s);
};
/* 추측 없이 풀리는 판인가 */
function noGuess(seed,lv){var v=new Solver(seed,lv);return v.run();}
/* 봇이 둘 차례: 생각으로 풀고, 막히면 지뢰 아닌 칸 하나를 엶(봇은 판을 다 아는 셈). 끝까지 칸 목록 */
function botPlan(seed,lv){
  var v=new Solver(seed,lv),s=v.s,N=s.w*s.h,r=7;
  function rnd(){r=(r*1103515245+12345)%2147483648;return r/2147483648;}
  for(var g=0;g<2000&&!clr(s);g++){
    v.run();if(clr(s)) break;
    /* 막힘: 열린 칸 둘레의 안전한 칸 하나 */
    var cand=[];for(var i=0;i<N;i++){if(s.o[i]||s.mine[i])continue;var nb=nbrs(lv,i);for(var k=0;k<nb.length;k++)if(s.o[nb[k]]===1){cand.push(i);break;}}
    if(!cand.length)for(i=0;i<N;i++)if(!s.o[i]&&!s.mine[i])cand.push(i);
    var q=cand[Math.floor(rnd()*cand.length)];open(s,q);v.steps.push(q);v.stuck=false;
  }
  return v.steps;
}
function pickSeed(){var b=new Uint32Array(1),n;try{crypto.getRandomValues(b);n=b[0]%32000+1;}catch(e){n=1+Math.floor(Math.random()*32000);}return n;}

/* 순위: 다 맞춘 사람 먼저(걸린 시간 + 밟은 수×10초 가 짧은 순, 같으면 덜 밟은 순) →
   못 맞춘 사람은 연 칸이 많은 순, 같으면 덜 밟은 순(그것도 같으면 같은 등수). r = [{op,bm,clr,ms}] */
function tot(a){return (a.ms||0)+(a.bm||0)*PEN;}
function cmp(a,b){
  if(!!a.clr!==!!b.clr) return a.clr?-1:1;
  if(a.clr){if(tot(a)!==tot(b)) return tot(a)-tot(b);return (a.bm||0)-(b.bm||0);}
  if(a.op!==b.op) return b.op-a.op;
  return (a.bm||0)-(b.bm||0);
}
function ranks(r){return r.map(function(a){var k=1;r.forEach(function(b){if(cmp(b,a)<0)k++;});return k;});}
/* 점수(순위표용): 연 칸 비율×400 (내림) + 다 맞추면 200과 판 시간에서 남긴 초(벌칙 포함 시간 기준) − 밟은 수×10, 0 아래는 0 */
function points(a,lv,limMs){
  var safe=size(lv)-LV[lv].m,p=Math.floor((a.op||0)*400/safe);
  if(a.clr) p+=200+Math.max(0,Math.floor((limMs-tot(a))/1000));
  return Math.max(0,p-(a.bm||0)*10);
}
/* ───── 차례 모드: 한 판을 모두 함께 씀. 정한 순서대로 한 사람이 한 칸씩 열고, 지뢰를 연 사람은 탈락 ─────
   - 판: 단계 11(9×9 지뢰 18)·12(12×12 지뢰 34)·13(16×16 지뢰 60). 가운데 칸은 처음부터 열림. 추측이 필요한 판도 나옴
   - 기록 = 연 칸 번호(두 글자)를 차례대로 이은 글. 누가 열었는지는 순서로 정해짐(자리 0부터, 탈락한 사람은 건너뜀)
   - 지뢰 아닌 칸을 다 열었는데 2명 이상 살아 있으면 살아남은 사람끼리 새 판(다음 판)으로 이어감. 차례는 이어서.
     새 판 번호 = rseed(처음 번호, 판 수). 5판째까지 다 열면 그때 살아 있는 사람 모두 공동 1등
   - 끝: 살아남은 사람이 1명 이하
   - 순위: 살아남은 사람이 1등, 탈락한 사람은 늦게 탈락할수록 높음
   - 연 칸(oc): 자리마다 자기 차례에 연 안전한 칸 수. 숫자 0 칸이라 둘레까지 저절로 열린 칸도 그 사람 몫,
     판마다 처음부터 열려 있는 가운데 칸(과 저절로 열린 둘레)은 누구 몫도 아님, 지뢰를 연 차례는 0칸 */
var TROUND=5;
function okT(lv){return lv===11||lv===12||lv===13;}
function rseed(seed,r){return r?((seed*7+r*7919)%32000)+1:seed;}
function tplay(seed,lv,n,log){
  if(!okT(lv)||!(n>=2&&n<=8)||typeof log!=="string"||log.length%2||log.length>2*size(lv)*TROUND||!RE.test(log)) return null;
  var rd=0,s=deal(seed,lv),dead=[],oc=[],alive=n,cur=0,i,rs=0;
  for(i=0;i<n;i++){dead.push(-1);oc.push(0);}
  function done(){return alive<=1||(clr(s)&&rd>=TROUND-1);}
  for(var k=0;k<log.length;k+=2){
    if(done()) return null;
    var r=open(s,dec(log.substr(k,2)));if(r===null) return null;
    if(r==="b"){dead[cur]=k/2;alive--;}else oc[cur]+=r;
    for(i=1;i<=n;i++){var c=(cur+i)%n;if(dead[c]<0){cur=c;break;}}
    if(clr(s)&&alive>1&&rd<TROUND-1){rd++;s=deal(rseed(seed,rd),lv);rs=k/2+1;}
  }
  return {s:s,dead:dead,oc:oc,alive:alive,cur:cur,mv:log.length/2,rd:rd,rs:rs,over:done()};
}
function tranks(dead){
  return dead.map(function(d){var k=1;dead.forEach(function(e){if(d>=0&&(e<0||e>d))k++;});return k;});
}
/* 차례 모드 점수(순위표용): 등수 점수 (인원-등수)×60 (1등이면 100 더) + 내가 연 안전한 칸 수×10 */
function trank(rank,n){return Math.max(0,(n-rank)*60)+(rank===1?100:0);}
function tpoints(rank,n,oc){return trank(rank,n)+Math.max(0,oc|0)*10;}
/* 차례 모드 봇: 보이는 숫자만으로 확실한 칸을 찾고(수준이 낮으면 가끔 못 찾은 셈), 없으면 가장 덜 위험해 보이는 칸을 찍음 */
function tbot(s,lv,rnd){
  var v=Object.create(Solver.prototype);v.s=clone(s);v.km=new Uint8Array(s.w*s.h);
  var p=lv===1?.5:lv===2?.85:1,N=s.w*s.h,i;
  if(rnd()<p){var sf=v.find();if(sf.length) return sf[Math.floor(rnd()*sf.length)];}
  else v.find();
  var C=v.cons(),risk={},left=s.m,unk=[];
  for(i=0;i<N;i++){if(s.o[i]===2||v.km[i])left--;else if(!s.o[i])unk.push(i);}
  if(!unk.length){for(i=0;i<N;i++)if(!s.o[i])return i;return -1;}
  var base=left/unk.length;
  C.forEach(function(c){var q=c.r/c.u.length;c.u.forEach(function(x){risk[x]=Math.max(risk[x]||0,q);});});
  var best=2,cand=[];
  unk.forEach(function(x){var q=risk[x]!=null?risk[x]:base;if(lv===1)q=rnd();if(q<best-1e-9){best=q;cand=[x];}else if(Math.abs(q-best)<1e-9)cand.push(x);});
  return cand[Math.floor(rnd()*cand.length)];
}
root.MS={LV:LV,PEN:PEN,okLv:okLv,size:size,startCell:startCell,nbrs:nbrs,mines:mines,deal:deal,clone:clone,open:open,clr:clr,enc:enc,dec:dec,replay:replay,chord:chord,
  Solver:Solver,noGuess:noGuess,botPlan:botPlan,pickSeed:pickSeed,tot:tot,cmp:cmp,ranks:ranks,points:points,okT:okT,rseed:rseed,TROUND:TROUND,tplay:tplay,tranks:tranks,trank:trank,tpoints:tpoints,tbot:tbot};
})(typeof window!=="undefined"?window:globalThis);
