/* 루도 규칙 두뇌. 화면·시간·통신을 모릅니다. 브라우저와 node 양쪽에서 돕니다.
   한 바퀴 40칸, 색마다 도착 칸 4개. 말 자리 pos: -1 = 집, 0~39 = 바깥 길(자기 출발 칸부터 센 거리), 40~43 = 도착 칸.
   규칙(사용자가 정함): 말 4개. 6 이면 집에서 나올 수 있고 한 번 더(몇 번이든). 상대 말이 있는 칸에 멈추면 어디서든 잡음(출발 칸 포함, 나오면서도).
   잡거나 도착해도 덤은 없음. 자기 말끼리는 한 칸에 겹칠 수 없어, 앞에 있는 말을 먼저 옮겨야 함. 도착 칸을 넘는 수로는 못 감.
   나와 있는 자기 말이 하나도 없으면(시작할 때, 다 잡혔을 때) 차례가 올 때 말 하나가 저절로 나옴.
   도착 칸에 들어갔어도 아직 끝까지 못 간 말은 나와 있는 말로 침 → 그때는 6 으로만 꺼냄.
   고르는 룰 두 가지: block(건너뛰기) 0 = 건너뛸 수 있음, 1 = 내 말은 못 건너뜀, 2 = 어떤 말도 못 건너뜀(그 칸에 멈춰 잡는 것은 됨).
     start(길에 내 말이 없을 때) auto = 저절로 나옴, three = 6 이 나올 때까지 세 번 굴림, one = 한 번만 굴림. auto 가 아니면 모두 집에서 시작.
     end(끝나는 조건) f = 1등이 나오면 끝(나머지는 들어간 말이 많은 순, 같으면 같은 등수), a = 모두 골인할 때까지(한 명만 남으면 꼴찌가 정해져 끝). */
(function(root){
"use strict";
var LAP=40,LAST=43;
function abs(c,r){return (c*10+r)%LAP;}
var START={auto:1,three:1,one:1};
function newGame(players,o){
  var n=players.length,cs=n===2?[0,2]:[0,1,2,3],start=o&&START[o.start]?o.start:"auto",block=o&&(o.block===1||o.block===2)?o.block:0,end=o&&o.end==="a"?"a":"f";
  return {mode:start+"-"+block+"-"+end,end:end,fin:[],block:block,start:start,tries:0,k:4,P:players.map(function(p,i){return {id:p.id,name:p.name,bot:p.bot||0,c:cs[i]};}),
    pos:players.map(function(){return [start==="auto"?0:-1,-1,-1,-1];}),
    st:players.map(function(){return {cap:0,lost:0,six:0};}),turn:o&&o.first||0,die:0,seq:0,over:false,en:0,ev:[]};
}
function dest(p,d){return p<0?(d===6?0:-1):p+d>LAST?-1:p+d;}
/* 지나가는 길(p 와 to 사이)에 건너뛸 수 없는 말이 있나 */
function blocked(g,p,to){
  if(!g.block||p<0) return false;
  var s=g.turn,c=g.P[s].c,r,q;
  for(r=p+1;r<to;r++){
    if(g.pos[s].indexOf(r)>=0) return true;
    if(g.block===2&&r<LAP) for(q=0;q<g.P.length;q++) if(q!==s&&g.pos[q].some(function(x){return x>=0&&x<LAP&&abs(g.P[q].c,x)===abs(c,r);})) return true;
  }
  return false;
}
function legal(g){
  var a=[],ps=g.pos[g.turn];
  if(g.die) ps.forEach(function(p,i){var to=dest(p,g.die);if(to>=0&&ps.indexOf(to)<0&&!blocked(g,p,to))a.push(i);});
  return a;
}
function log(g,e){e.i=++g.en;e.s=g.turn;g.ev.push(e);if(g.ev.length>16)g.ev.shift();return e;}
/* 이 말을 옮기면 잡히는 말들 [[자리,말]] */
function hits(g,s,to){
  var out=[];if(to<0||to>=LAP) return out;
  var a=abs(g.P[s].c,to);
  g.pos.forEach(function(ps,q){if(q!==s)ps.forEach(function(p,i){if(p>=0&&p<LAP&&abs(g.P[q].c,p)===a)out.push([q,i]);});});
  return out;
}
function put(g,t,to,auto){
  var s=g.turn,from=g.pos[s][t],h=hits(g,s,to);
  g.pos[s][t]=to;
  h.forEach(function(x){g.pos[x[0]][x[1]]=-1;g.st[x[0]].lost++;g.st[s].cap++;});
  var e=log(g,{t:"move",k:t,a:from,b:to,h:h});if(auto)e.auto=1;
  return e;
}
/* 굴리기 직전: 바깥 길에 말이 없으면 하나가 저절로 나옴 */
/* 끝까지 간 말: 도착 칸에 있고, 그 안쪽 칸이 모두 내 말로 차 있음 */
function settled(ps,p){if(p<LAP)return false;for(var r=p+1;r<=LAST;r++)if(ps.indexOf(r)<0)return false;return true;}
function bare(g){var ps=g.pos[g.turn];return ps.indexOf(-1)>=0&&!ps.some(function(p){return p>=0&&!settled(ps,p);});}
function enter(g){
  var ps=g.pos[g.turn];
  g.tries=0;if(g.start==="auto"&&bare(g)) put(g,ps.indexOf(-1),0,true);
}
function next(g){do g.turn=(g.turn+1)%g.P.length; while(g.fin.indexOf(g.turn)>=0);g.die=0;enter(g);}
function again(g){g.die=0;enter(g);}
function roll(g,d){
  if(g.over||g.die||!(d>=1&&d<=6)||d!==Math.floor(d)) return false;
  g.seq++;g.die=d;
  var e=log(g,{t:"roll",d:d});
  if(d===6) g.st[g.turn].six++;
  if(!legal(g).length){e.x="none";if(d===6)again(g);else if(g.start==="three"&&bare(g)&&++g.tries<3){e.x="try";e.n=g.tries;g.die=0;}else next(g);}
  return true;
}
function move(g,t){
  if(g.over||legal(g).indexOf(t)<0) return false;
  var d=g.die,e=put(g,t,dest(g.pos[g.turn][t],d));
  if(g.pos[g.turn].every(function(p){return p>=LAP;})){
    g.fin.push(g.turn);
    if(g.end==="f"||g.fin.length>=g.P.length-1){g.over=true;g.die=0;e.x="win";}
    else{e.x="fin";e.n=g.fin.length;next(g);}
    return true;
  }
  if(d===6){e.x="again";again(g);}else next(g);
  return true;
}
function dist(g,s){return g.pos[s].reduce(function(a,p){return a+p+1;},0);}   /* 집 0, 출발 칸 1 … 다 넣으면 170 */
function homeN(g,s){return g.pos[s].filter(function(p){return p>=LAP;}).length;}
function ranking(g){
  var a=g.P.map(function(p,s){return {s:s,score:dist(g,s),home:homeN(g,s)};});
  a.forEach(function(x){var i=g.fin.indexOf(x.s);x.rank=i>=0?i+1:1+a.filter(function(y){return y.home>x.home;}).length;});
  return a.sort(function(x,y){return x.rank-y.rank||y.score-x.score||x.s-y.s;});
}
/* 잡힐 위험: 1~6 칸 뒤의 상대 말, 상대 출발 칸에 서 있는데 그 상대가 나올 말이 있는 경우 */
function danger(g,s,r){
  if(r<0||r>=LAP) return 0;
  var a=abs(g.P[s].c,r),n=0;
  g.pos.forEach(function(ps,q){
    if(q===s) return;
    ps.forEach(function(p){if(p<0||p>=LAP)return;var gap=(a-abs(g.P[q].c,p)+LAP)%LAP;if(gap>=1&&gap<=6&&p+gap<LAP)n++;});
    if(abs(g.P[q].c,0)===a&&ps.indexOf(-1)>=0) n+=ps.some(function(p){return p>=0&&!settled(ps,p);})||g.start!=="auto"?1:5;
  });
  return n;
}
/* 봇: 1 쉬움(대개 아무거나) 2 보통 3 어려움 */
function bot(g,lv,rnd){
  rnd=rnd||Math.random;var L=legal(g),s=g.turn,best=L[0],bv=-1e9;
  if(lv===1&&rnd()<.7) return L[Math.floor(rnd()*L.length)];
  L.forEach(function(t){
    var p=g.pos[s][t],to=dest(p,g.die),v=rnd()*(lv===3?.5:6);
    hits(g,s,to).forEach(function(h){v+=24+g.pos[h[0]][h[1]]*.8;});
    if(p<0) v+=18; if(to>=LAP&&p<LAP) v+=22;
    if(lv===3) v+=(danger(g,s,p)-danger(g,s,to))*(6+to*.45);
    v+=to*.12;
    if(v>bv){bv=v;best=t;}
  });
  return best;
}
function audit(g){
  var bad=[],on={};
  g.pos.forEach(function(ps,s){
    if(ps.length!==4)bad.push("말 수");
    ps.forEach(function(p,i){
      if(p<-1||p>LAST)bad.push("자리 "+p);
      if(p>=0&&ps.indexOf(p)!==i)bad.push("내 말 겹침");
      if(p>=0&&p<LAP){var a=abs(g.P[s].c,p);if(on[a])bad.push("겹침");on[a]=1;}
    });
  });
  if(g.die&&!legal(g).length)bad.push("못 움직이는데 기다림");
  if(!g.over&&!g.die&&g.start==="auto"&&bare(g))bad.push("안 나옴");
  return bad;
}
var A={LAP:LAP,LAST:LAST,abs:abs,dest:dest,newGame:newGame,legal:legal,roll:roll,move:move,hits:hits,ranking:ranking,dist:dist,homeN:homeN,bot:bot,audit:audit};
if(typeof module!=="undefined"&&module.exports) module.exports=A; else root.LUDO=A;
})(this);
