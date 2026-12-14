/* 에어하키: 판 규칙과 퍽 물리, 봇. 화면·연결은 모름(순수 계산). window.HK
   좌표: 탁자 가운데 (0,0), x 오른쪽(-0.5~0.5), y 는 1번 자리 쪽(-1~1). 0번 자리는 y<0 쪽 끝에 골대가 있어요.
   단위는 대략 1 = 1m 로 생각합니다(탁자 1m × 2m). */
(function(){
"use strict";
var HW=0.5,HL=1.0,GOAL=0.17,PR=0.04,MR=0.066,VMAX=4.4,MV=9,E_WALL=0.88,E_HIT=0.86,FRIC=0.2,H=1/240;
/* 퍽이 한쪽에 너무 오래 머물면(아무도 안 치면) 상대에게 넘어감 */
var HOLD=9;

function puck(side){return {x:0,y:side===0?-0.42:0.42,vx:0,vy:0};}
function mallet(seat){return {x:0,y:seat===0?-HL+0.2:HL-0.2,vx:0,vy:0};}
function clampM(m,seat){
  m.x=Math.max(-HW+MR,Math.min(HW-MR,m.x));
  if(seat===0) m.y=Math.max(-HL+MR,Math.min(0,m.y)); else m.y=Math.max(0,Math.min(HL-MR,m.y));
  return m;
}
function speed(p){return Math.sqrt(p.vx*p.vx+p.vy*p.vy);}
function cap(p,v){var s=speed(p);if(s>v){p.vx*=v/s;p.vy*=v/s;}}
/* 말렛을 목표 쪽으로 움직임(한 번에 갈 수 있는 거리 제한). 속도도 적어 둠 */
function moveM(m,tx,ty,dt,seat,vmax){
  var dx=tx-m.x,dy=ty-m.y,d=Math.sqrt(dx*dx+dy*dy),s=(vmax||MV)*dt,ox=m.x,oy=m.y;
  if(d>s){dx*=s/d;dy*=s/d;}
  m.x+=dx;m.y+=dy;clampM(m,seat);
  if(dt>0){m.vx=(m.x-ox)/dt;m.vy=(m.y-oy)/dt;}
  return m;
}
/* 퍽을 dt 초만큼 움직임. M = 말렛 두 개(없으면 null), use[i] 가 참인 말렛하고만 부딪힘.
   말렛에 ox, oy(이번 장면 전 자리)가 있으면 그 사이를 잘게 나눠 움직이며 부딪혀 봅니다(빠르게 휘두르면 퍽을 뚫고 지나가지 않게).
   일이 생기면 ev(종류, 값): "wall"(세기), "hit"(자리, 세기), "goal"(넣은 자리) — goal 이 나면 멈추고 그 자리를 돌려줌 */
function step(p,dt,M,use,ev){
  var n=Math.max(1,Math.ceil(dt/H)),h=dt/n,i,k,f=Math.exp(-FRIC*h),mm=[{},{}];
  for(i=0;i<n;i++){
    if(M) for(k=0;k<2;k++){var q=M[k],u=(i+1)/n;mm[k].vx=q.vx;mm[k].vy=q.vy;if(q.ox!=null){mm[k].x=q.ox+(q.x-q.ox)*u;mm[k].y=q.oy+(q.y-q.oy)*u;}else{mm[k].x=q.x;mm[k].y=q.y;}}
    p.x+=p.vx*h;p.y+=p.vy*h;p.vx*=f;p.vy*=f;
    if(p.x<-HW+PR){p.x=-HW+PR;if(p.vx<0){p.vx=-p.vx*E_WALL;if(ev)ev("wall",Math.abs(p.vx));}}
    else if(p.x>HW-PR){p.x=HW-PR;if(p.vx>0){p.vx=-p.vx*E_WALL;if(ev)ev("wall",Math.abs(p.vx));}}
    var inMouth=Math.abs(p.x)<GOAL-PR*0.2;
    if(!inMouth){
      if(p.y<-HL+PR){p.y=-HL+PR;if(p.vy<0){p.vy=-p.vy*E_WALL;if(ev)ev("wall",Math.abs(p.vy));}}
      else if(p.y>HL-PR){p.y=HL-PR;if(p.vy>0){p.vy=-p.vy*E_WALL;if(ev)ev("wall",Math.abs(p.vy));}}
    }else{
      if(p.y<-HL-PR*0.6){if(ev)ev("goal",1);return 1;}
      if(p.y>HL+PR*0.6){if(ev)ev("goal",0);return 0;}
    }
    /* 골대 기둥(모서리 점) */
    for(k=0;k<4;k++){
      var cx=k&1?GOAL:-GOAL,cy=k&2?HL:-HL,dx=p.x-cx,dy=p.y-cy,d2=dx*dx+dy*dy;
      if(d2<PR*PR&&d2>1e-9){var d=Math.sqrt(d2),nx=dx/d,ny=dy/d,vn=p.vx*nx+p.vy*ny;p.x=cx+nx*PR;p.y=cy+ny*PR;if(vn<0){p.vx-=(1+E_WALL)*vn*nx;p.vy-=(1+E_WALL)*vn*ny;if(ev)ev("wall",-vn);}}
    }
    if(M) for(k=0;k<2;k++){
      if(!use||!use[k]) continue;
      var m=mm[k];dx=p.x-m.x;dy=p.y-m.y;d2=dx*dx+dy*dy;var rr=PR+MR;
      if(d2<rr*rr){
        d=Math.sqrt(d2)||1e-6;nx=d2>1e-12?dx/d:0;ny=d2>1e-12?dy/d:(k===0?1:-1);
        p.x=m.x+nx*rr;p.y=m.y+ny*rr;
        var rvx=p.vx-m.vx,rvy=p.vy-m.vy;vn=rvx*nx+rvy*ny;
        if(vn<0){p.vx-=(1+E_HIT)*vn*nx;p.vy-=(1+E_HIT)*vn*ny;cap(p,VMAX);if(ev)ev("hit",k,-vn);}
        /* 벽에 끼면: 퍽은 벽 안에 두고, 그래도 겹치면 말렛을 밀어냄(말렛이 퍽을 뚫고 덮지 않게) */
        if(p.x<-HW+PR)p.x=-HW+PR;if(p.x>HW-PR)p.x=HW-PR;
        if(!inMouth){if(p.y<-HL+PR)p.y=-HL+PR;if(p.y>HL-PR)p.y=HL-PR;}
        dx=m.x-p.x;dy=m.y-p.y;d2=dx*dx+dy*dy;
        if(d2<rr*rr*0.999){
          d=Math.sqrt(d2);if(d<1e-6){dx=0;dy=k===0?-1:1;d=1;}
          var q2=M[k];q2.x=p.x+dx/d*rr;q2.y=p.y+dy/d*rr;clampM(q2,k);q2.ox=q2.x;q2.oy=q2.y;m.x=q2.x;m.y=q2.y;
          /* 구석에 갇힌 퍽은 벽을 따라 미끄러져 빠져나감 */
          var tx=-ny,ty=nx,tv=p.vx*tx+p.vy*ty;if(Math.abs(tv)<0.3){var sg=(p.x*tx+p.y*ty)>0?-1:1;p.vx+=tx*0.3*sg;p.vy+=ty*0.3*sg;}
        }
      }
    }
  }
  return -1;
}
/* 멈춰 있는 퍽(서브 기다리는 중 등)과 말렛이 겹치면 말렛만 밀어냄 */
function sep(m,seat,p){var dx=m.x-p.x,dy=m.y-p.y,d=Math.sqrt(dx*dx+dy*dy),rr=PR+MR;if(d>=rr)return false;if(d<1e-6){dx=0;dy=seat===0?-1:1;d=1;}m.x=p.x+dx/d*rr;m.y=p.y+dy/d*rr;clampM(m,seat);return true;}
/* 퍽이 어느 쪽에 있나(0 또는 1). 가운데 줄 바로 위면 지난 값 */
function side(p,prev){if(p.y<-0.004)return 0;if(p.y>0.004)return 1;return prev==null?0:prev;}

/* ── 봇: 목표 자리를 정해 줌. 자기 쪽을 아래(y<0)로 돌려 생각합니다 ── */
var BOTV={1:2.0,2:3.1,3:4.4},BOTR={1:.24,2:.12,3:.05};
function flip(o){return {x:-o.x,y:-o.y,vx:-(o.vx||0),vy:-(o.vy||0)};}
function predictX(px,py,vx,vy,ty){
  if(vy>=-1e-3) return px;
  var t=(ty-py)/vy,x=px+vx*t,w=HW-PR,span=2*w;
  x=((x+w)%(2*span)+2*span)%(2*span);if(x>span)x=2*span-x;return x-w;
}
function bot(lv,seat,P,me,mem,t){
  var p=seat===0?P:flip(P),m=seat===0?me:flip(me),home=-HL+0.2,tx,ty,spd=BOTV[lv]||3.1;
  mem=mem||{};
  /* 반응이 늦은 봇은 조금 전에 본 퍽을 봄 */
  if(!mem.seen||t-mem.at>BOTR[lv]*1000){mem.seen={x:p.x,y:p.y,vx:p.vx,vy:p.vy};mem.at=t;mem.jit=(Math.sin(t*0.0137+seat)*0.5)*(lv===1?.14:lv===2?.07:.03);}
  var s=mem.seen,sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy);
  if(s.y<0&&(s.vy>-0.6||s.y<home+0.05)&&!(s.vy<-1.6)){
    /* 내 쪽에 느린 퍽: 뒤로 돌아가 상대 골대 쪽으로 밀어 침 */
    var ax=mem.jit*3,ay=HL,dx=ax-s.x,dy=ay-s.y,d=Math.sqrt(dx*dx+dy*dy)||1;dx/=d;dy/=d;
    var bx=s.x-dx*(PR+MR+0.02),by=s.y-dy*(PR+MR+0.02),gap=Math.hypot(m.x-bx,m.y-by);
    if(s.y<m.y+0.01){tx=s.x+(s.x>m.x?-1:1)*(PR+MR+0.02);ty=s.y-(PR+MR+0.03);}   /* 퍽이 내 뒤에 있으면 돌아 들어감 */
    else if(gap<0.05){tx=s.x+dx*0.25;ty=s.y+dy*0.25;spd*=1.25;}              /* 바로 뒤: 밀어 침 */
    else{tx=bx;ty=by;}
  }else if(s.vy<-0.2){
    /* 다가오는 퍽: 골대 앞에서 막음 */
    ty=home+0.02;tx=predictX(s.x,s.y,s.vx,s.vy,ty)+mem.jit;
    tx=Math.max(-GOAL-0.06,Math.min(GOAL+0.06,tx*0.85));
    if(lv>=2&&s.y<-0.15&&sp<3) {ty=Math.max(home,s.y-0.25);}
  }else{
    tx=s.x*0.45;ty=home+0.04;
  }
  var o={x:tx,y:ty,v:spd};
  if(seat===1){o.x=-o.x;o.y=-o.y;}
  return o;
}

/* ── 판(점수) ── */
var TO={5:1,7:1,11:1};
function newMatch(players,opts){
  var to=TO[opts&&opts.to]?+opts.to:7;
  return {P:players.map(function(p,i){return {id:p.id,name:p.name,bot:p.bot||0,c:i};}),to:to,mode:String(to),sc:[0,0],pn:0,serve:+(opts&&opts.first)%2||0,over:false,win:-1,
    st:[{g:0,v:0,hit:0,lead:0,down:0},{g:0,v:0,hit:0,lead:0,down:0}],log:[]};
}
/* 한 골. who = 넣은 자리 */
function goal(g,who){
  if(g.over) return false;
  var o=1-who;g.sc[who]++;g.st[who].g++;g.pn++;g.serve=o;g.log.push(who);
  var d=g.sc[who]-g.sc[o];if(d<0&&-d>g.st[who].down)g.st[who].down=-d;
  if(d>g.st[o].down) g.st[o].down=d;            /* 상대가 가장 크게 뒤졌던 점수 차 */
  if(g.sc[who]>=g.to){g.over=true;g.win=who;}
  return true;
}
function ranking(g){
  return g.P.map(function(p,i){return {s:i,score:g.sc[i],rank:g.over?(g.win===i?1:2):(g.sc[i]>=g.sc[1-i]?1:2)};}).sort(function(a,b){return a.rank-b.rank||b.score-a.score;});
}
/* 보이는 빠르기(km/h): 작은 탁자라 실제 오락실 탁자 크기로 늘려 보여 줌 */
function kmh(v){return Math.round(v*10.3);}

window.HK={sep:sep,HW:HW,HL:HL,GOAL:GOAL,PR:PR,MR:MR,VMAX:VMAX,MV:MV,HOLD:HOLD,puck:puck,mallet:mallet,clampM:clampM,moveM:moveM,step:step,side:side,speed:speed,bot:bot,newMatch:newMatch,goal:goal,ranking:ranking,kmh:kmh};
})();
