/* 윷놀이 규칙 두뇌. 화면·시간·통신을 모릅니다. 브라우저와 node 양쪽에서 돕니다.
   판 29칸(노드 번호):
     바깥 1~19 와 0(참먹이). 0 이 오른쪽 아래, 1~4 오른쪽 위로, 5 = 모(오른쪽 위 모서리), 6~9 위쪽, 10 = 뒷모(왼쪽 위), 11~14 왼쪽, 15 = 찌모(왼쪽 아래), 16~19 아래쪽.
     대각선 가: 5 → 20 → 21 → 22(방, 가운데) → 23 → 24 → 15
     대각선 나: 10 → 25 → 26 → 22(방) → 27 → 28 → 0
   말 자리: -1 = 아직 안 나간 말, 0~28 = 판 위, 99 = 난 말(끝까지 감).
   순정 규칙(가장 흔한 것):
     윷가락 4개. 도(1) 개(2) 걸(3) 윷(4) 모(5). 빽도(옵션) = 표시한 가락 하나만 뒤집힌 도 → 한 칸 뒤로.
     윷·모가 나오면 한 번 더 던지고, 던진 결과를 모아 원하는 순서·원하는 말에 하나씩 씀.
     모·뒷모에 "멈추면" 다음 걸음은 대각선으로, 방에 멈추면 참먹이 쪽으로. 지나가기만 하면 바깥 길 그대로.
     내 말 위에 멈추면 업힘(같이 다님). 상대 말 위에 멈추면 잡음(상대 말은 처음으로) + 한 번 더 던짐.
     참먹이(0)를 지나야 남. 참먹이에 딱 멈추면 그 자리에 서 있음(잡힐 수 있음).
     빽도: 판 위 말을 한 칸 뒤로. 판 위에 말이 없으면 버림. 1번 칸에서 빽도면 참먹이로(다음 걸음에 남).
     말을 먼저 다 내보낸 사람이 1등, 나머지는 난 말 수 → 남은 거리 순.
   재주 윷놀이(mode "s"): 순정 규칙 + 보물 칸(3·8·13·18번)에 멈추면 재주 카드 1장(최대 2장). 시작할 때 1장.
     카드는 내 차례에 한 장만 씀. 한 번 더 / 점지(도·개·걸 고르기) / 순풍(개 하나 덤) / 다시 던지기 / 회오리(상대 말 3칸 뒤로) / 덫(빈 칸, 상대가 멈추면 처음으로).
   카드 이름·효과는 이 게임에서 새로 지었습니다. */
(function(root){
"use strict";
var DONE=99,OUT=[];
for(var i=1;i<19;i++)OUT[i]=i+1;OUT[19]=0;
var NX={20:21,21:22,23:24,24:15,25:26,26:22,27:28,28:0};
var PREV={20:5,21:20,23:22,24:23,25:10,26:25,27:22,28:27};
var PREDS={22:[21,26],15:[14,24],0:[19,28]};
var TREASURE=[3,8,13,18],CORNER={5:1,10:1,22:1};
var NAMES={"-1":"빽도",1:"도",2:"개",3:"걸",4:"윷",5:"모"};
var CARDS={more:"한 번 더",pick:"점지",wind:"순풍",redo:"다시 던지기",gust:"회오리",trap:"덫"};
var CARDK=["more","pick","wind","redo","gust","trap"];
var CARDD={more:"이번 차례에 윷을 한 번 더 던져요.",pick:"다음에 던질 결과를 도·개·걸 중에서 골라요.",wind:"개(2칸) 하나를 덤으로 얻어요.",
  redo:"방금 나온 결과 하나를 버리고 다시 던져요.",gust:"상대 말(업힌 말까지) 하나를 세 칸 뒤로 보내요.",trap:"빈 칸에 덫을 놓아요. 상대 말이 거기 멈추면 처음으로 돌아가요."};
/* 한 걸음 앞으로. first = 이번 걸음이 이 이동의 첫 걸음인지, prev = 바로 전 칸 */
function step(cur,first,prev){
  if(cur===-1) return 1;
  if(cur===0) return DONE;
  if(first&&cur===5) return 20;
  if(first&&cur===10) return 25;
  if(cur===22) return first?27:prev===21?23:27;
  if(cur<20) return OUT[cur];
  return NX[cur];
}
/* from 에서 n 칸 갔을 때 밟는 칸들. 마지막이 도착 칸(99 면 남) */
function path(from,n){
  var a=[],cur=from,prev=null;
  for(var s=0;s<n;s++){var nx=step(cur,s===0,prev);prev=cur;cur=nx;a.push(cur);if(cur===DONE)break;}
  return a;
}
function back1(cur,pv){
  if(cur===1) return 0;
  if(PREDS[cur]) return PREDS[cur].indexOf(pv)>=0?pv:PREDS[cur][0];
  if(PREV[cur]!=null) return PREV[cur];
  return cur-1;
}
/* 남은 걸음(지름길을 잘 탔을 때의 가장 짧은 거리). 순위·봇 판단용 */
var REM=(function(){
  var r={};r[DONE]=0;
  function f(n,d){if(d>40)return 99;if(n===DONE)return 0;var a=[step(n,false,null)];if(n===5)a.push(20);if(n===10)a.push(25);if(n===22)a=[27];
    var b=99;a.forEach(function(x){b=Math.min(b,1+f(x,d+1));});return b;}
  for(var n=-1;n<=28;n++)r[n]=f(n,0);
  return r;
})();
var FULL=REM[-1];
function newGame(players,o,rnd){
  rnd=rnd||Math.random;
  var n=players.length,k=o&&(o.k===2||o.k===3)?o.k:4,mode=o&&o.mode==="s"?"s":"p",bk=o&&o.back===0?0:1;
  var g={mode:mode+"-"+bk+"-"+k,skill:mode==="s",back:bk,k:k,
    P:players.map(function(p,i){return {id:p.id,name:p.name,bot:p.bot||0,c:i};}),
    pos:players.map(function(){var a=[];for(var i=0;i<k;i++)a.push(-1);return a;}),
    pv:players.map(function(){var a=[];for(var i=0;i<k;i++)a.push(null);return a;}),
    st:players.map(function(){return {cap:0,lost:0,yut:0,mo:0,bk:0,card:0,trap:0};}),
    cards:players.map(function(){return [];}),traps:[],
    turn:o&&o.first?o.first%n:0,ph:"throw",res:[],bonus:0,used:false,pick:false,
    seq:0,over:false,fin:[],en:0,ev:[]};
  if(g.skill) g.cards.forEach(function(h){h.push(CARDK[Math.floor(rnd()*CARDK.length)]);});
  return g;
}
function log(g,e){e.i=++g.en;e.s=e.s==null?g.turn:e.s;g.ev.push(e);if(g.ev.length>24)g.ev.shift();return e;}
function onBoard(p){return p>=0&&p<DONE;}
function group(g,s,t){var p=g.pos[s][t],a=[];if(!onBoard(p))return [t];g.pos[s].forEach(function(q,i){if(q===p)a.push(i);});return a;}
/* 움직일 수 있는 말 대표들: 판 위 무리마다 하나, 안 나간 말 중 하나 */
function movers(g,s,r){
  var ps=g.pos[s],seen={},a=[];
  ps.forEach(function(p,i){
    if(p===DONE) return;
    if(p===-1){if(r<0||seen.w)return;seen.w=1;a.push(i);return;}
    if(seen[p])return;seen[p]=1;a.push(i);
  });
  return a;
}
function usable(g,r){return movers(g,g.turn,r).length>0;}
/* 옮길 수 있는 [결과 번호, 말] 목록. 같은 값의 결과는 하나만 */
function legal(g){
  if(g.over||g.ph!=="move") return [];
  var out=[],seen={};
  g.res.forEach(function(r,ri){if(seen[r])return;seen[r]=1;movers(g,g.turn,r).forEach(function(t){out.push([ri,t]);});});
  return out;
}
/* 도착 칸 계산(빽도 포함) */
function dest(g,s,t,r){
  var p=g.pos[s][t];
  if(r<0) return {to:back1(p,g.pv[s][t]),path:[back1(p,g.pv[s][t])],prev:p};
  var a=path(p,r);return {to:a[a.length-1],path:a,prev:a.length>1?a[a.length-2]:p};
}
function trapAt(g,n){for(var i=0;i<g.traps.length;i++)if(g.traps[i].n===n)return g.traps[i];return null;}
function settle(g){
  /* 움직일 수 없는 결과(판 위 말이 없을 때 빽도)는 버림. 다 쓰면 덤 던지기 또는 다음 사람 */
  if(g.over) return;
  if(g.ph==="move"){
    var keep=[];g.res.forEach(function(r){if(usable(g,r))keep.push(r);else log(g,{t:"skip",r:r});});g.res=keep;
    if(!g.res.length){if(g.bonus>0){g.bonus--;g.ph="throw";}else nextTurn(g);}
  }
}
function nextTurn(g){
  var n=g.P.length;
  do g.turn=(g.turn+1)%n; while(g.fin.indexOf(g.turn)>=0&&g.fin.length<n);
  g.ph="throw";g.res=[];g.bonus=0;g.used=false;g.pick=false;
  log(g,{t:"turn"});
}
/* 던진 가락 모양(4개, 0번이 빽도 표시 가락). true = 평평한 면(배)이 위 */
function faces(r,rnd){
  rnd=rnd||Math.random;
  if(r===-1) return [true,false,false,false];
  var up=r===5?0:r,f=[false,false,false,false],idx=[0,1,2,3];
  if(r===1) idx=[1,2,3];                       /* 그냥 도는 표시 없는 가락이 뒤집힘 */
  for(var i=idx.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),x=idx[i];idx[i]=idx[j];idx[j]=x;}
  for(i=0;i<up;i++)f[idx[i]]=true;
  return f;
}
/* 실제 윷가락처럼: 가락마다 배(평평한 면)가 위로 올 확률 0.6 */
function cast(rnd,bk){
  rnd=rnd||Math.random;var f=[],n=0;
  for(var i=0;i<4;i++){f.push(rnd()<0.6);if(f[i])n++;}
  var r=n===0?5:n;
  if(n===1&&f[0]&&bk) r=-1;
  return {r:r,f:f};
}
function throwIt(g,r,f){
  if(g.over||g.ph!=="throw") return false;
  if(!(r===-1||r>=1&&r<=5)||r!==Math.floor(r)) return false;
  if(r===-1&&!g.back) return false;
  if(g.pick&&!(r>=1&&r<=3)) return false;
  g.seq++;
  var e=log(g,{t:"throw",r:r,f:f||faces(r)});if(g.pick)e.pick=1;
  g.pick=false;g.res.push(r);
  if(r===4)g.st[g.turn].yut++;if(r===5)g.st[g.turn].mo++;if(r<0)g.st[g.turn].bk++;
  if(r<4) g.ph="move";
  settle(g);
  return true;
}
function draw(g,s,rnd){
  if(!g.skill||g.cards[s].length>=2) return null;
  var c=CARDK[Math.floor((rnd||Math.random)()*CARDK.length)];g.cards[s].push(c);return c;
}
function home(g,q,list){list.forEach(function(i){g.pos[q][i]=-1;g.pv[q][i]=null;});}
function move(g,ri,t,rnd){
  if(g.over||g.ph!=="move") return false;
  var r1=g.res[ri],p1=g.pos[g.turn][t];
  if(r1==null||p1==null||p1===DONE||r1<0&&p1===-1) return false;
  var s=g.turn,r=g.res[ri],grp=group(g,s,t),from=g.pos[s][t],d=dest(g,s,t,r),to=d.to;
  g.res.splice(ri,1);g.seq++;
  grp.forEach(function(i){g.pos[s][i]=to;g.pv[s][i]=to===DONE?null:d.prev;});
  var e=log(g,{t:"move",k:grp,a:from,b:to,r:r,path:d.path,h:[]});
  if(to!==DONE){
    /* 잡기 */
    g.pos.forEach(function(ps,q){if(q===s)return;var hit=[];ps.forEach(function(p,i){if(p===to)hit.push(i);});
      if(hit.length){e.h.push([q,hit]);home(g,q,hit);g.st[q].lost+=hit.length;g.st[s].cap+=hit.length;}});
    if(e.h.length){g.bonus++;e.again=1;}
    if(g.skill){
      var tr=trapAt(g,to);
      if(tr&&tr.s!==s){home(g,s,grp);g.traps.splice(g.traps.indexOf(tr),1);e.trap=tr.s;g.st[tr.s].trap+=grp.length;}
      else if(TREASURE.indexOf(to)>=0){var c=draw(g,s,rnd);if(c){e.card=c;g.st[s].card++;}else e.full=1;}
    }
  }
  if(g.pos[s].every(function(p){return p===DONE;})){
    g.fin.push(s);e.x="win";g.over=true;g.res=[];g.ph="over";return true;
  }
  settle(g);
  return true;
}
/* 재주 카드. a = {k: 말 번호(회오리는 [자리, 말]), n: 칸(덫)} */
function cardOk(g,ci,a){
  if(!g.skill||g.over||g.used) return false;
  var s=g.turn,c=g.cards[s][ci];if(!c) return false;
  a=a||{};
  switch(c){
    case "more": return true;
    case "pick": return g.ph==="throw"&&!g.pick;
    case "wind": return true;
    case "redo": return g.ph==="move"&&g.res.length>0;
    case "gust":
      if(!Array.isArray(a.k)||a.k[0]===s||!g.pos[a.k[0]]) return false;
      return onBoard(g.pos[a.k[0]][a.k[1]]);
    case "trap":
      return a.n>=1&&a.n<=28&&a.n===Math.floor(a.n)&&!trapAt(g,a.n)&&!g.pos.some(function(ps){return ps.indexOf(a.n)>=0;});
  }
  return false;
}
function gustTo(g,q,t){
  var cur=g.pos[q][t],pv=g.pv[q][t],steps=0,guard=0;
  while(steps<3&&guard++<12){
    if(cur===1){cur=-1;break;}
    var nx=back1(cur,pv);pv=null;cur=nx;steps++;
  }
  /* 다른 사람 말이 있는 칸이면 더 뒤로 */
  while(cur>=0&&g.pos.some(function(ps,o){return o!==q&&ps.indexOf(cur)>=0;})&&guard++<20){cur=cur===1?-1:back1(cur,null);}
  return cur;
}
function card(g,ci,a){
  if(!cardOk(g,ci,a)) return false;
  var s=g.turn,c=g.cards[s].splice(ci,1)[0],e={t:"card",c:c};
  g.used=true;g.seq++;
  if(c==="more"){g.bonus++;}
  else if(c==="pick"){g.pick=true;}
  else if(c==="wind"){g.res.push(2);}
  else if(c==="redo"){e.r=g.res.pop();g.ph="throw";}
  else if(c==="gust"){
    var q=a.k[0],grp=group(g,q,a.k[1]),from=g.pos[q][a.k[1]],to=gustTo(g,q,a.k[1]);
    grp.forEach(function(i){g.pos[q][i]=to;g.pv[q][i]=null;});
    e.q=q;e.k=grp;e.a=from;e.b=to;
  }
  else if(c==="trap"){
    var mine=g.traps.filter(function(x){return x.s===s;});
    if(mine.length>=2){g.traps.splice(g.traps.indexOf(mine[0]),1);e.old=mine[0].n;}
    g.traps.push({n:a.n,s:s});e.n=a.n;
  }
  log(g,e);
  /* 순풍을 던지기 중에 쓰면 던지기를 마친 뒤 같이 씀(던지기 단계 그대로) */
  if(c==="wind"&&g.ph==="move") settle(g);
  return true;
}
function doneN(g,s){return g.pos[s].filter(function(p){return p===DONE;}).length;}
function left(g,s){return g.pos[s].reduce(function(a,p){return a+REM[p];},0);}
function score(g,s){return doneN(g,s)*100+(g.k*FULL-left(g,s));}
function ranking(g){
  var a=g.P.map(function(p,s){return {s:s,home:doneN(g,s),left:left(g,s),score:score(g,s)};});
  a.forEach(function(x){var i=g.fin.indexOf(x.s);x.rank=i>=0?i+1:1+a.filter(function(y){return g.fin.indexOf(y.s)>=0||y.home>x.home||y.home===x.home&&y.left<x.left;}).length;});
  return a.sort(function(x,y){return x.rank-y.rank||y.score-x.score||x.s-y.s;});
}
/* 칸 n 이 상대에게 잡힐 위험(1~5칸 뒤 상대 말 수, 빽도 포함 대략) */
function danger(g,s,n){
  if(!onBoard(n)) return 0;
  var d=0;
  g.pos.forEach(function(ps,q){if(q===s)return;var seen={};ps.forEach(function(p){if(p===DONE||seen[p])return;seen[p]=1;
    for(var r=1;r<=5;r++){var a=path(p,r);if(a[a.length-1]===n){d+=[0,.15,.35,.35,.13,.03][r];}}
  });});
  return d;
}
/* 봇: 1 쉬움 2 보통 3 어려움. 반환: {t:"move",ri,k} 또는 {t:"card",ci,a} 또는 null */
function evalMove(g,ri,t,lv){
  var s=g.turn,r=g.res[ri],grp=group(g,s,t),d=dest(g,s,t,r),to=d.to,n=grp.length,v=0,from=g.pos[s][t];
  if(to===DONE) v+=30*n;
  else{
    g.pos.forEach(function(ps,q){if(q!==s)ps.forEach(function(p){if(p===to)v+=(lv>=3?40:28)+ (FULL-REM[p])*1.5;});});
    if(g.pos[s].some(function(p,i){return p===to&&grp.indexOf(i)<0;})) v+=5;
    if(CORNER[to]) v+=6;
    if(g.skill&&TREASURE.indexOf(to)>=0&&g.cards[s].length<2) v+=7;
    var tr=g.skill&&trapAt(g,to);if(tr&&tr.s!==s) v-=40*n;
    if(lv>=2){var dw=lv>=3?1.6:1.1;v-=(danger(g,s,to)*(FULL-REM[to]+6)*n*dw)-(danger(g,s,from)*(FULL-REM[from]+6)*n*dw);}
  }
  v+=(REM[from]-REM[to])*n*1.2;
  if(r<0&&from===1) v+=4;            /* 1번에서 빽도 → 참먹이 */
  if(from===-1) v+=2;
  return v;
}
function bot(g,lv,rnd){
  rnd=rnd||Math.random;
  var s=g.turn;
  if(g.over) return null;
  /* 카드 */
  if(g.skill&&!g.used&&lv>=2&&g.cards[s].length){
    for(var ci=0;ci<g.cards[s].length;ci++){
      var c=g.cards[s][ci],a=null;
      if(c==="more"&&g.ph==="throw") return {t:"card",ci:ci};
      if(c==="wind"&&g.ph==="move") return {t:"card",ci:ci};
      if(c==="pick"&&g.ph==="throw"&&g.res.length===0) return {t:"card",ci:ci};
      if(c==="gust"){
        var best=null,bv=0;g.pos.forEach(function(ps,q){if(q===s)return;ps.forEach(function(p,i){if(onBoard(p)){var v=(FULL-REM[p])*group(g,q,i).length;if(v>bv){bv=v;best=[q,i];}}});});
        if(best&&bv>=6) return {t:"card",ci:ci,a:{k:best}};
      }
      if(c==="trap"&&g.ph==="throw"){
        var cand=[];g.pos.forEach(function(ps,q){if(q===s)return;ps.forEach(function(p){if(onBoard(p))[1,2,3].forEach(function(r){var w=path(p,r),n=w[w.length-1];if(n!==DONE&&n!==0)cand.push(n);});});});
        for(var j=0;j<cand.length;j++){a={n:cand[j]};if(cardOk(g,ci,a))return {t:"card",ci:ci,a:a};}
      }
      if(c==="redo"&&g.ph==="move"){var last=g.res[g.res.length-1];if((last===1||last===-1)&&lv>=2){var cap=legal(g).some(function(x){return evalMove(g,x[0],x[1],lv)>=28;});if(!cap)return {t:"card",ci:ci};}}
    }
  }
  if(g.ph==="throw"){
    if(g.pick){
      /* 잡을 수 있는 값이 있으면 그것, 아니면 걸 */
      var bestR=3,bvR=-1e9;[1,2,3].forEach(function(r){g.res.push(r);var L=movers(g,s,r).map(function(t){return evalMove(g,g.res.length-1,t,3);});g.res.pop();var m=Math.max.apply(null,L.concat([-1e9]));if(m>bvR){bvR=m;bestR=r;}});
      return {t:"throw",r:bestR};
    }
    return {t:"throw"};
  }
  var L=legal(g);if(!L.length) return null;
  if(lv===1&&rnd()<.6){var x=L[Math.floor(rnd()*L.length)];return {t:"move",ri:x[0],k:x[1]};}
  var bm=L[0],bvm=-1e9;
  L.forEach(function(x){var v=evalMove(g,x[0],x[1],lv)+rnd()*(lv===3?.5:4);if(v>bvm){bvm=v;bm=x;}});
  return {t:"move",ri:bm[0],k:bm[1]};
}
function audit(g){
  var bad=[];
  g.pos.forEach(function(ps,s){
    if(ps.length!==g.k)bad.push("말 수");
    ps.forEach(function(p){if(!(p===-1||p===DONE||p>=0&&p<=28))bad.push("자리 "+p);
      if(onBoard(p))g.pos.forEach(function(qs,q){if(q!==s&&qs.indexOf(p)>=0)bad.push("한 칸에 두 사람");});});
  });
  if(!g.over&&g.ph==="move"&&!legal(g).length)bad.push("못 움직이는데 기다림");
  if(!g.over&&g.ph!=="move"&&g.ph!=="throw")bad.push("단계 "+g.ph);
  if(g.traps.some(function(t){return t.n<1||t.n>28;}))bad.push("덫 자리");
  return bad;
}
var A={DONE:DONE,TREASURE:TREASURE,NAMES:NAMES,CARDS:CARDS,CARDD:CARDD,CARDK:CARDK,FULL:FULL,REM:REM,
  newGame:newGame,path:path,back1:back1,step:step,legal:legal,movers:movers,dest:dest,group:group,cast:cast,faces:faces,
  throwIt:throwIt,move:move,card:card,cardOk:cardOk,gustTo:gustTo,trapAt:trapAt,ranking:ranking,doneN:doneN,left:left,score:score,bot:bot,evalMove:evalMove,audit:audit};
if(typeof module!=="undefined"&&module.exports) module.exports=A; else root.YUT=A;
})(this);
