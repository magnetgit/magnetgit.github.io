/* 루도 규칙 두뇌. 화면·시간·통신을 모릅니다. 브라우저와 node 양쪽에서 돕니다.
   말 자리 pos: -1 = 집, 0~50 = 바깥 길(자기 출발 칸부터 센 거리), 51~55 = 마지막 길, 56 = 도착.
   규칙: 6 이 나와야 집에서 나옴(첫 말 하나는 나온 채 시작). 6 이면 한 번 더(잡거나 도착해도 덤은 없음). 자기 말끼리는 한 칸에 겹칠 수 없어, 앞에 있는 말을 먼저 옮겨야 함. 6 이 세 번 이어지면 차례를 잃음.
   어느 칸에서든 상대 말이 있는 칸에 멈추면 잡음(출발 칸도 마찬가지, 집에서 나오면서도 잡음). 바깥 길에 안전한 칸은 없음. 도착은 딱 맞는 수로만. 먼저 말을 다 넣은 사람이 나오면 판이 끝나고, 나머지는 나아간 거리로 등수. */
(function(root){
"use strict";
var END=56;
function abs(c,r){return (c*13+r)%52;}
function newGame(players,o){
  var k=o&&o.mode==="quick"?2:4,n=players.length,cs=n===2?[0,2]:[0,1,2,3];
  return {mode:k===2?"quick":"classic",k:k,P:players.map(function(p,i){return {id:p.id,name:p.name,bot:p.bot||0,c:cs[i]};}),
    pos:players.map(function(){var a=[0];while(a.length<k)a.push(-1);return a;}),
    st:players.map(function(){return {cap:0,lost:0,six:0};}),turn:o&&o.first||0,die:0,six:0,seq:0,over:false,en:0,ev:[]};
}
function can(p,d){return p<0?d===6:p<END&&p+d<=END;}
function legal(g){var a=[];var ps=g.pos[g.turn];if(g.die)ps.forEach(function(p,i){var to=p<0?0:p+g.die;if(can(p,g.die)&&(to===END||ps.indexOf(to)<0))a.push(i);});return a;}
function log(g,e){e.i=++g.en;e.s=g.turn;g.ev.push(e);if(g.ev.length>16)g.ev.shift();return e;}
function next(g){g.turn=(g.turn+1)%g.P.length;g.six=0;g.die=0;}
function roll(g,d){
  if(g.over||g.die||!(d>=1&&d<=6)||d!==Math.floor(d)) return false;
  g.seq++;g.die=d;
  var e=log(g,{t:"roll",d:d});
  if(d===6){g.six++;g.st[g.turn].six++;}else g.six=0;
  if(g.six===3){e.x="three";next(g);return true;}
  if(!legal(g).length){e.x="none";if(d===6)g.die=0;else next(g);}
  return true;
}
/* 이 말을 옮기면 잡히는 말들 [[자리,말]] */
function hits(g,s,to){
  var out=[],c=g.P[s].c;
  if(to<0||to>50) return out;
  var a=abs(c,to);
  g.pos.forEach(function(ps,q){if(q!==s)ps.forEach(function(p,i){if(p>=0&&p<=50&&abs(g.P[q].c,p)===a)out.push([q,i]);});});
  return out;
}
function move(g,t){
  if(g.over||legal(g).indexOf(t)<0) return false;
  var s=g.turn,d=g.die,from=g.pos[s][t],to=from<0?0:from+d,h=hits(g,s,to);
  g.pos[s][t]=to;
  h.forEach(function(x){g.pos[x[0]][x[1]]=-1;g.st[x[0]].lost++;g.st[s].cap++;});
  var e=log(g,{t:"move",k:t,a:from,b:to,h:h});
  if(g.pos[s].every(function(p){return p===END;})){g.over=true;g.die=0;e.x="win";return true;}
  if(d===6){e.x="again";g.die=0;}
  else next(g);
  return true;
}
function dist(g,s){return g.pos[s].reduce(function(a,p){return a+(p<0?0:p+1);},0);}   /* 집 0, 출발 칸 1, 도착 57 */
function homeN(g,s){return g.pos[s].filter(function(p){return p===END;}).length;}
function ranking(g){
  var a=g.P.map(function(p,s){return {s:s,score:dist(g,s),home:homeN(g,s)};});
  a.forEach(function(x){x.rank=1+a.filter(function(y){return y.score>x.score;}).length;});
  return a.sort(function(x,y){return x.rank-y.rank||x.s-y.s;});
}
/* 1~6 칸 뒤에 상대 말이 몇이나 있나(잡힐 위험) */
function danger(g,s,r){
  if(r<0||r>50) return 0;
  var a=abs(g.P[s].c,r),n=0;
  g.pos.forEach(function(ps,q){if(q!==s)ps.forEach(function(p){if(p<0||p>50)return;var gap=(a-abs(g.P[q].c,p)+52)%52;if(gap>=1&&gap<=6&&p+gap<=50)n++;});});
  return n;
}
/* 봇: 1 쉬움(대개 아무거나) 2 보통 3 어려움 */
function bot(g,lv,rnd){
  rnd=rnd||Math.random;var L=legal(g),s=g.turn,best=L[0],bv=-1e9;
  if(lv===1&&rnd()<.7) return L[Math.floor(rnd()*L.length)];
  L.forEach(function(t){
    var p=g.pos[s][t],to=p<0?0:p+g.die,v=rnd()*(lv===3?.5:6);
    hits(g,s,to).forEach(function(h){v+=24+g.pos[h[0]][h[1]]*.8;});
    if(p<0) v+=18; if(to===END) v+=22; else if(to>50&&p<=50) v+=14;
    if(lv===3){v+=(danger(g,s,p)-danger(g,s,to))*(6+to*.45);}
    v+=to*.12;
    if(v>bv){bv=v;best=t;}
  });
  return best;
}
function audit(g){
  var bad=[];g.pos.forEach(function(ps,s){if(ps.length!==g.k)bad.push("말 수");ps.forEach(function(p,i){
    if(p<-1||p>END)bad.push("자리 "+p);
    if(p>=0&&p<=50)g.pos.forEach(function(qs,q){if(q>s)qs.forEach(function(r){if(r>=0&&r<=50&&abs(g.P[q].c,r)===abs(g.P[s].c,p))bad.push("겹침");});});
  });});
  g.pos.forEach(function(ps){ps.forEach(function(p,i){if(p>=0&&p<END&&ps.indexOf(p)!==i)bad.push("내 말 겹침");});});
  if(g.die&&!legal(g).length)bad.push("못 움직이는데 기다림");
  return bad;
}
var A={END:END,abs:abs,newGame:newGame,legal:legal,roll:roll,move:move,hits:hits,ranking:ranking,dist:dist,homeN:homeN,bot:bot,audit:audit};
if(typeof module!=="undefined"&&module.exports) module.exports=A; else root.LUDO=A;
})(this);
