/* 포켓볼 규칙 두뇌. 화면·시간·통신을 모릅니다. 공의 움직임은 phys.js 가 계산합니다.
   mode "8": 두 편(편마다 1명 이상, 편 안에서는 차례가 올 때마다 번갈아 침). 민무늬 1~7 / 줄무늬 9~15 를 다 넣고 8번을 넣으면 승리.
   mode "9": 사람마다 한 편. 가장 낮은 번호를 먼저 맞혀야 하고, 9번을 넣으면 승리.
   끝나는 조건은 finish() 한 곳에만 있습니다. */
(function(root){
"use strict";
var PH=root.PPHYS||(typeof require!=="undefined"?require("./phys.js"):null);
/* players: [{id,name,bot,team}] */
function newGame(players,mode,rnd){
  var g={mode:mode,P:players.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0,miss:0,out:false,pots:0,run:0,best:0,foul:0,shots:0,brk:0};}),
    S:[],cur:0,b:PH.rack(mode,rnd),hand:2,brk:true,n:0,over:false,win:-1,last:null,ev:0};
  if(mode==="8"){var A=[[],[]];players.forEach(function(p,i){A[p.team?1:0].push(i);});g.S=A.map(function(m){return {m:m,i:0,grp:0,lost:false};});}
  else g.S=players.map(function(p,i){return {m:[i],i:0,grp:0,lost:false};});
  g.cur=Math.floor(rnd()*g.S.length)%g.S.length;
  return g;
}
function who(g){if(g.over)return -1;var s=g.S[g.cur];return s.m[s.i%s.m.length];}
function sideOf(g,pi){for(var i=0;i<g.S.length;i++)if(g.S[i].m.indexOf(pi)>=0)return i;return -1;}
function left(b,grp){var a=[],i;for(i=grp===1?1:9;i<=(grp===1?7:15);i++)if(b[i])a.push(i);return a;}   /* grp 1 민무늬, 2 줄무늬 */
/* 먼저 맞혀도 되는 공들 */
function legal(g,si){
  var i;
  if(g.mode==="9"){for(i=1;i<10;i++)if(g.b[i])return [i];return [];}
  var s=g.S[si==null?g.cur:si],a=s.grp?left(g.b,s.grp):left(g.b,1).concat(left(g.b,2));
  return a.length?a:[8];
}
function alive(g){var a=[];g.S.forEach(function(s,i){if(!s.lost)a.push(i);});return a;}
function finish(g,si,why){g.over=true;g.win=si;g.why=why;}
function nextSide(g){
  if(g.over) return;
  var s=g.S[g.cur];s.i=(s.i+1)%s.m.length;var k=0;
  do{g.cur=(g.cur+1)%g.S.length;}while(g.S[g.cur].lost&&++k<20);
  fixMember(g);
}
function fixMember(g){var s=g.S[g.cur],k=0;while(g.P[s.m[s.i]].out&&k++<s.m.length)s.i=(s.i+1)%s.m.length;}
/* 한 번 치기. 성공하면 true. q 는 PH.clampIn 을 거친 값 */
function shoot(g,q){
  if(g.over) return false;
  var bef=g.b.map(function(b){return b?b.slice():null;});
  if(g.hand){
    if(q.cx!=null){if(!PH.canPlace(bef,q.cx,q.cy,g.hand===2))return false;bef[0]=[q.cx,q.cy];}
    else if(!bef[0]||!PH.canPlace(bef,bef[0][0],bef[0][1],g.hand===2))bef[0]=PH.freeSpot(bef);
  }
  if(!bef[0]) return false;
  var pi=who(g),p=g.P[pi],si=g.cur,s=g.S[si],ok=legal(g),r=PH.run(bef,q),brk=g.brk;
  var pots=r.pots.filter(function(x){return x>0;}),scratch=r.pots.indexOf(0)>=0,foul="";
  if(scratch) foul="흰 공이 빠짐";
  else if(!r.first) foul="아무 공도 못 맞힘";
  else if(!(brk&&g.mode==="8")&&ok.indexOf(r.first)<0) foul=g.mode==="9"?ok[0]+"번을 먼저 맞혀야 함":ok[0]===8&&ok.length===1?"8번을 먼저 맞혀야 함":"내 공을 먼저 맞혀야 함";
  else if(brk&&!pots.length&&r.rails<4) foul="공이 덜 흩어짐";
  else if(!brk&&!pots.length&&!r.railAfter) foul="쿠션에 닿은 공이 없음";
  g.b=r.balls;g.n++;g.ev++;g.brk=false;g.hand=0;p.miss=0;p.shots++;
  g.last={n:g.n,in:q,bef:bef,pi:pi,pots:pots,foul:foul,t:r.t,brk:brk,grp:0,respot:0};
  var again=false;
  if(foul){p.foul++;p.run=0;}
  if(g.mode==="8"){
    if(pots.indexOf(8)>=0){
      if(brk){PH.respot(g.b,8);g.last.respot=8;pots=pots.filter(function(x){return x!==8;});}
      else if(!foul&&ok.length===1&&ok[0]===8){p.pots++;p.run++;p.best=Math.max(p.best,p.run);if(brk)p.brk++;finish(g,si,"8번을 넣음");return true;}
      else{finish(g,1-si,foul?"8번을 넣으면서 파울":"8번을 너무 일찍 넣음");return true;}
    }
    if(!foul&&pots.length){
      if(brk) again=true;
      else{
        if(!s.grp){var gr=pots[0]<8?1:2;s.grp=gr;g.S[1-si].grp=3-gr;g.last.grp=gr;}
        again=pots.some(function(x){return s.grp===1?x<8:x>8;});
      }
    }
    if(!foul) pots.forEach(function(x){if(!s.grp||(s.grp===1?x<8:x>8)){p.pots++;p.run++;if(brk)p.brk++;}});
  }else{
    if(pots.indexOf(9)>=0){
      if(!foul){pots.forEach(function(){p.pots++;p.run++;});if(brk)p.brk++;p.best=Math.max(p.best,p.run);finish(g,si,brk?"첫 샷에 9번!":"9번을 넣음");return true;}
      PH.respot(g.b,9);g.last.respot=9;pots=pots.filter(function(x){return x!==9;});
    }
    if(!foul&&pots.length){again=true;pots.forEach(function(){p.pots++;p.run++;if(brk)p.brk++;});}
  }
  p.best=Math.max(p.best,p.run);
  if(foul){g.hand=1;if(!g.b[0])g.b[0]=PH.freeSpot(g.b);}
  if(!again){p.run=0;nextSide(g);}
  return true;
}
/* 사람이 빠짐 */
function drop(g,pi){
  var p=g.P[pi];if(!p||p.out||g.over) return false;
  var mine=who(g)===pi;p.out=true;g.ev++;
  var si=sideOf(g,pi),s=g.S[si];
  if(s.m.every(function(k){return g.P[k].out;})){
    s.lost=true;var a=alive(g);
    if(a.length<=1){finish(g,a.length?a[0]:-1,"상대가 나감");return true;}
  }
  if(mine){if(s.lost)nextSide(g);else fixMember(g);if(!g.brk)g.hand=1;}
  return true;
}
/* 시간 초과. 세 번 이어서 넘기면 빠진 것으로 봄 */
function skip(g){
  if(g.over) return false;
  var pi=who(g),p=g.P[pi];p.miss++;p.run=0;g.ev++;g.skip={n:(g.skip?g.skip.n:0)+1,pi:pi};
  if(p.miss>=3) return drop(g,pi);
  p.foul++;nextSide(g);if(!g.brk)g.hand=1;
  return true;
}
/* 순위: [{si,rank,pots}] */
function ranking(g){
  var a=g.S.map(function(s,i){return {si:i,lost:s.lost,pots:s.m.reduce(function(t,k){return t+g.P[k].pots;},0)};});
  a.sort(function(x,y){return (y.si===g.win)-(x.si===g.win)||x.lost-y.lost||y.pots-x.pots||x.si-y.si;});
  a.forEach(function(x,i){var q=a[i-1];x.rank=i>1&&q.lost===x.lost&&q.pots===x.pots?q.rank:i+1;});
  return a;
}
function audit(g){
  var bad=[],i,j;
  if(!g.over&&who(g)<0) bad.push("차례 없음");
  if(!g.over&&g.P[who(g)].out) bad.push("나간 사람 차례");
  if(!g.over&&g.S[g.cur].lost) bad.push("진 편 차례");
  if(!g.over&&!g.b[0]) bad.push("흰 공 없음");
  for(i=0;i<16;i++)if(g.b[i]){
    if(Math.abs(g.b[i][0])>PH.HX+.07||Math.abs(g.b[i][1])>PH.HY+.08)bad.push("공이 밖에 "+i);
    for(j=0;j<i;j++)if(g.b[j]){var ex=g.b[i][0]-g.b[j][0],ey=g.b[i][1]-g.b[j][1];if(Math.sqrt(ex*ex+ey*ey)<2*PH.R*.97)bad.push("공 겹침 "+j+","+i);}
  }
  if(g.mode==="8"&&!g.over&&!g.b[8]) bad.push("8번 없음");
  if(g.mode==="9"&&!g.over&&!g.b[9]) bad.push("9번 없음");
  return bad;
}
var API={newGame:newGame,who:who,sideOf:sideOf,left:left,legal:legal,shoot:shoot,drop:drop,skip:skip,ranking:ranking,audit:audit};
if(typeof module!=="undefined"&&module.exports) module.exports=API;
root.POOL=API;
})(typeof window!=="undefined"?window:globalThis);
