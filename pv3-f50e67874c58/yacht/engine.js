/* 요트 다이스 규칙 두뇌. 화면·시간·통신을 모릅니다. 브라우저와 node 양쪽에서 돕니다.
   규칙은 원래 요트 다이스(라운지)와 똑같습니다: 주사위 5개, 한 차례에 최대 3번 굴리기, 12칸을 한 번씩 채움.
   모두가 자기 점수판을 동시에 채웁니다(차례를 기다리지 않음). 12칸을 다 채운 사람끼리 총점으로 등수.
   상단(1~6) 합이 63 이상이면 +35. 칸 번호 0~11 = Aces, Deuces, Threes, Fours, Fives, Sixes, Choice, 4 of a Kind, Full House, S. Straight, L. Straight, Yacht.
   판 g = {P:[{id,name,bot}], B:[자리마다 점수판], over}
   점수판 b = {d:[눈 5개], h:[붙잡기 0/1 5개], r:이번 차례 굴린 수, sc:[칸 12개, 안 채우면 null], t:[[눈,굴린 수,칸,점수]…], n:굴림 번호, k:채운 번호} */
(function(root){
"use strict";
var CATS=[["Aces","1의 합"],["Deuces","2의 합"],["Threes","3의 합"],["Fours","4의 합"],["Fives","5의 합"],["Sixes","6의 합"],
  ["Choice","5개의 합"],["4 of a Kind","4개 이상 · 합"],["Full House","3+2 · 합"],["S. Straight","4연속 · 15"],["L. Straight","5연속 · 30"],["Yacht","5개 같음 · 50"]];
var KO=["1","2","3","4","5","6","초이스","포카드","풀하우스","스몰 스트레이트","라지 스트레이트","요트"];
function calc(d,i){
  var c=[0,0,0,0,0,0,0],s=0,k;for(k=0;k<d.length;k++){c[d[k]]++;s+=d[k];}
  if(i<6) return c[i+1]*(i+1);
  if(i===6) return s;
  var mx=Math.max.apply(null,c);
  if(i===7) return mx>=4?s:0;
  if(i===8){var nz=c.filter(function(x){return x>0;}).sort().join();return nz==="2,3"?s:0;}
  function has(a){return a.every(function(v){return c[v]>0;});}
  if(i===9) return has([1,2,3,4])||has([2,3,4,5])||has([3,4,5,6])?15:0;
  if(i===10) return has([1,2,3,4,5])||has([2,3,4,5,6])?30:0;
  return mx===5?50:0;
}
function totals(sc){var up=0,lo=0;(sc||[]).forEach(function(v,i){if(v==null)return;if(i<6)up+=v;else lo+=v;});var bonus=up>=63?35:0;return {up:up,bonus:bonus,lo:lo,total:up+bonus+lo};}
function fresh(){return {d:[1,2,3,4,5],h:[0,0,0,0,0],r:0,sc:[null,null,null,null,null,null,null,null,null,null,null,null],t:[],n:0,k:0};}
function newGame(players){
  return {P:players.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0};}),B:players.map(fresh),over:false};
}
function done(b){return b.sc.every(function(v){return v!==null;});}
function openCats(b){var a=[];b.sc.forEach(function(v,i){if(v===null)a.push(i);});return a;}
/* 굴리기: keep[i] 가 1 인 주사위는 그대로, 나머지는 vals 에서 차례로 꺼냄 */
function roll(g,s,keep,vals){
  var b=g.B[s];if(!b||g.over||done(b)||b.r>=3) return false;
  keep=b.r===0?[0,0,0,0,0]:[0,1,2,3,4].map(function(i){return keep&&keep[i]?1:0;});
  if(keep.every(Boolean)) return false;
  var k=0;b.d=b.d.map(function(v,i){return keep[i]?v:vals[k++];});
  if(b.d.some(function(v){return !(v>=1&&v<=6);})) return false;
  b.h=keep;b.r++;b.n++;b.m=[0,1,2,3,4].map(function(i){return keep[i]?0:1;});
  return true;
}
function hold(g,s,h){var b=g.B[s];if(!b||g.over||b.r<1||b.r>=3||done(b))return false;b.h=[0,1,2,3,4].map(function(i){return h&&h[i]?1:0;});return true;}
function score(g,s,c){
  var b=g.B[s];if(!b||g.over||b.r<1||!(c>=0&&c<12)||b.sc[c]!==null) return false;
  var p=calc(b.d,c);b.sc[c]=p;b.t.push([b.d.join(""),b.r,c,p]);b.r=0;b.h=[0,0,0,0,0];b.k++;b.last=[c,p];
  if(g.B.every(done)) g.over=true;
  return true;
}
/* 등수: 총점 높은 순, 같으면 같은 등수 */
function ranking(g){
  var a=g.P.map(function(p,s){return {s:s,t:totals(g.B[s].sc).total};});
  a.sort(function(x,y){return y.t-x.t||x.s-y.s;});
  a.forEach(function(x,i){x.rank=i&&a[i-1].t===x.t?a[i-1].rank:i+1;});
  return a;
}

/* ── 봇(요트봇): 원래 요트 다이스의 봇과 같은 생각법 ──
   칸 고르기: 칸마다 값(점수 + 보너스 사정 + 버리는 값)을 매겨 가장 좋은 칸. 붙잡기: 남은 굴림을 흉내 내 비교(몬테카를로).
   lv 1 쉬움(가끔 실수) 2 보통 3 어려움(32가지 붙잡기 모두 봄) */
var DUMP=[1,2,4,6,8,10,14,7,6,9,11,10];
function catValue(d,c,sc){
  var s=calc(d,c);if(s===0) return -DUMP[c];
  var v=s;
  if(c<6){var par=3*(c+1);v+=(s-par)*.9;var up=sc.slice(0,6).reduce(function(a,x){return a+(x||0);},0);if(up<63)v+=s>=par?6:-2;}
  if(c===6)v-=8;if(c===7)v+=2;if(c===8)v+=3;if(c===11)v+=10;
  return v;
}
function bestBox(d,open,sc){var bc=open[0],bv=-1e9;open.forEach(function(c){var v=catValue(d,c,sc);if(v>bv){bv=v;bc=c;}});return {c:bc,v:bv};}
function r6(){return 1+Math.floor(Math.random()*6);}
function countsOf(d){var c=[0,0,0,0,0,0,0];d.forEach(function(v){c[v]++;});return c;}
function greedyHold(d,open){
  var c=countsOf(d),face=6,f,run=[];for(f=6;f>=1;f--)if(c[f]>c[face])face=f;
  if(open.indexOf(9)>=0||open.indexOf(10)>=0) for(var a=1;a<=6;a++){var r=[];for(f=a;f<=6&&c[f];f++)r.push(f);if(r.length>run.length)run=r;}
  if(run.length>=4||(run.length===3&&c[face]<=2)){var used={};return d.map(function(v){if(run.indexOf(v)>=0&&!used[v]){used[v]=1;return true;}return false;});}
  return d.map(function(v){return v===face;});
}
function evHold(d,h,open,sc,n,left,smart){
  var sum=0;
  for(var k=0;k<n;k++){
    var x=d.map(function(v,i){return h[i]?v:r6();});
    if(left>1){
      var h2=greedyHold(x,open);
      if(smart){
        var bv=bestBox(x,open,sc).v,stop=true;
        obviousHolds(x,open).forEach(function(hh){var e=evHold(x,hh,open,sc,10,1,false);if(e>bv){bv=e;h2=hh;stop=false;}});
        if(stop){sum+=bestBox(x,open,sc).v;continue;}
      }
      x=x.map(function(v,i){return h2[i]?v:r6();});
    }
    sum+=bestBox(x,open,sc).v;
  }
  return sum/n;
}
var ALL=[];for(var m=0;m<32;m++)ALL.push([0,1,2,3,4].map(function(i){return !!(m>>i&1);}));
function obviousHolds(d,open){
  var c=countsOf(d),out=[[false,false,false,false,false],[true,true,true,true,true],greedyHold(d,open)],f;
  for(f=1;f<=6;f++)if(c[f]>=2)out.push(d.map(function(v){return v===f;}));
  out.push(d.map(function(v){return c[v]>=2;}));
  var seen={};return out.filter(function(h){var k=h.join();if(seen[k])return false;seen[k]=1;return true;});
}
/* 지금 점수판에서 할 일 하나: {stop:true,cat} 또는 {stop:false,hold:[…]} */
function bot(b,lv){
  var open=openCats(b),now=bestBox(b.d,open,b.sc);
  function pickNow(){
    if(lv===1&&Math.random()<.15&&open.length>1){var rk=open.map(function(c){return {c:c,v:catValue(b.d,c,b.sc)};}).sort(function(a,z){return z.v-a.v;});return rk[1].c;}
    return now.c;
  }
  if(b.r>=3) return {stop:true,cat:pickNow()};
  var cands=lv===3?ALL:obviousHolds(b.d,open),n=lv===3?(b.r===1?60:200):lv===2?120:40,best=cands[0],bestEV=-1e9;
  cands.forEach(function(h){var e=evHold(b.d,h,open,b.sc,n,3-b.r,lv===3);if(e>bestEV){bestEV=e;best=h;}});
  if(lv===1&&Math.random()<.2)best=cands[Math.floor(Math.random()*cands.length)];
  var margin=lv===1?3:lv===2?1:.3;
  if(best.every(Boolean)||now.v>=bestEV-margin) return {stop:true,cat:pickNow()};
  return {stop:false,hold:best.map(function(x){return x?1:0;})};
}

/* ── 업적 조건(원래 요트 다이스와 같은 이름). 서버 claim_achievements 에 그대로 보냅니다 ── */
function feats(b){
  var f=[],turns=b.t.map(function(t){return {d:t[0].split("").map(Number),r:t[1],c:t[2],pts:t[3]};});
  function same(d){return d.every(function(x){return x===d[0];});}
  var ys=turns.filter(function(t){return same(t.d);}),tt=totals(b.sc);
  if(ys.length)f.push("yacht");
  if(ys.length>=2)f.push("yacht_twice");
  if(ys.some(function(t){return t.r===1;}))f.push("yacht_first");
  if(ys.some(function(t){return t.d[0]===6;}))f.push("six_yacht");
  if(ys.some(function(t){return t.d[0]===1;}))f.push("one_yacht");
  if(tt.bonus>0)f.push("bonus");
  if(b.sc[10]===30)f.push("l_straight");
  if(b.sc.every(function(x){return x!==null&&x>0;}))f.push("no_zero");
  if(b.sc.every(function(x){return x!==null;})&&tt.total<100)f.push("low_score");
  if(ys.length>=3)f.push("yacht_three");
  if(b.sc.slice(0,6).every(function(v,i){return v!==null&&v>=4*(i+1);}))f.push("upper_master");
  if(turns.some(function(t){return t.c===10&&t.pts===30&&t.r===1;}))f.push("first_lstraight");
  var lt=turns[turns.length-1];if(lt&&lt.c===11&&lt.pts===50)f.push("last_yacht");
  if(turns.length===12&&turns.every(function(t){return t.r===1;})&&tt.total>=150)f.push("gut_feeling");
  return f;
}
function yachts(b){return b.t.filter(function(t){return /^(\d)\1{4}$/.test(t[0]);}).length;}
function audit(g){
  var bad=[];
  g.B.forEach(function(b){
    if(b.d.length!==5||b.d.some(function(v){return !(v>=1&&v<=6);}))bad.push("눈");
    if(b.r<0||b.r>3)bad.push("굴린 수");
    if(b.sc.length!==12)bad.push("칸 수");
    b.sc.forEach(function(v,i){if(v!==null&&v>[5,10,15,20,25,30,30,30,30,15,30,50][i])bad.push("점수 "+i);});
    if(b.t.length!==b.sc.filter(function(v){return v!==null;}).length)bad.push("기록 수");
  });
  if(g.over&&!g.B.every(done))bad.push("일찍 끝남");
  return bad;
}
var A={CATS:CATS,KO:KO,calc:calc,totals:totals,newGame:newGame,done:done,openCats:openCats,roll:roll,hold:hold,score:score,ranking:ranking,bot:bot,bestBox:bestBox,feats:feats,yachts:yachts,audit:audit,fresh:fresh};
if(typeof module!=="undefined"&&module.exports) module.exports=A; else root.YACHT=A;
})(this);
