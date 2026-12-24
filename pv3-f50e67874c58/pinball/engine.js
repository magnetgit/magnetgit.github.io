/* 도깨비 야시장 핀볼: 규칙·물리 엔진(그림 없음). window.PB
   - 판 위 좌표(m): x 오른쪽 +, y 위쪽(판 안쪽) +. 판 너비 0.52, 길이 1.08. 공 반지름 0.0135.
   - 고정 걸음 1/120초, 걸음마다 4번 잘게 나눠 계산(1/480초). 벽은 모두 선분, 범퍼·기둥은 원, 플리퍼는 도는 캡슐.
   - 각자 자기 기기에서 자기 공을 굴림(방에서도). 다른 사람과 부딪히지 않음. 잔치(점수 2배)는 방장이 알려 주는 값(R.pm)만 받음.
   - 점수·수치는 이 파일 한 곳에. 직접 지은 판(다른 회사 기계·이름·그림과 무관). */
(function(root){
"use strict";
var DT=1/120,SUB=4,H=DT/SUB,BR=0.0135,GRAV=1.55,VMAX=5.2,
    W2=0.26,TOP=1.08,ARCY=0.82,LANEX=0.218,CX=-0.021,HW=0.239,
    FLEN=0.078,FRAD=0.0095,FREST=-0.52,FUP=0.50,FSPD=34,FBACK=20,
    SHX=0.239,SHY=0.047,
    BALLS=3,SAVE_T=10,MB_SAVE=14,HOLD_T=1.0;
function rng(s){s=(s>>>0)||1;return function(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

/* ── 판 모양 ── */
var SEG=[],CIR=[],L={};
function seg(ax,ay,bx,by,o){var s={ax:ax,ay:ay,bx:bx,by:by,e:.42,k:"wall"};if(o)for(var k in o)s[k]=o[k];SEG.push(s);return s;}
function mir(x){return 2*CX-x;}
(function build(){
  var i,a0,a1,n;
  /* 바깥 벽: 왼쪽, 오른쪽(발사 길 바깥), 위쪽 둥근 천장 */
  seg(-W2,-0.05,-W2,ARCY);seg(W2,0.0,W2,ARCY);
  n=28;for(i=0;i<n;i++){a0=Math.PI*i/n;a1=Math.PI*(i+1)/n;seg(W2*Math.cos(a0),ARCY+W2*Math.sin(a0),W2*Math.cos(a1),ARCY+W2*Math.sin(a1),{k:"arch"});}
  /* 발사 길: 안쪽 벽, 바닥(발사대), 한쪽으로만 열리는 문 */
  seg(LANEX,-0.05,LANEX,0.80);seg(LANEX,0.03,W2,0.03,{e:.1,k:"plg"});
  var gx=0.2476,gy=ARCY+Math.sqrt(W2*W2-gx*gx);
  seg(LANEX,0.80,gx,gy,{k:"gate",one:1,e:.3});
  L.gate=[LANEX,0.80,gx,gy];
  /* 아래쪽: 안길 가드, 슬링(세모 고무), 좌우 대칭(가운데 CX) */
  [1,-1].forEach(function(sd){
    function X(d){return CX-sd*d;}
    var S=sd>0?"L":"R";
    seg(X(.205),.300,X(.205),.200,{k:"guide"});seg(X(.205),.200,X(.104),.138,{k:"guide"});
    seg(X(.239),.366,X(.209),.330,{k:"guide",e:.35});     /* 바깥길 위 턱: 벽을 타고 내려온 공이 곧장 바깥길로 빠지지 않게 */
    seg(X(.168),.305,X(.168),.222,{k:"rub",e:.6});seg(X(.168),.222,X(.098),.180,{k:"rub",e:.6});
    seg(X(.098),.180,X(.168),.305,{k:"sling",id:S,e:.55});
    L["sling"+S]=[X(.168),.305,X(.168),.222,X(.098),.180];
    L["guide"+S]=[X(.205),.300,X(.205),.200,X(.104),.138];
    L["piv"+S]=[X(.098),.130];
    /* 바깥길 아래는 뚫림(빠짐). 안길·바깥길 지나감 감지 자리 */
    L["in"+S]=[X(.187),.262];L["out"+S]=[X(.222),.235];
  });
  /* 위쪽 길 3개(도·깨·비): 칸막이 4개 */
  [-.081,-.027,.027,.081].forEach(function(d){seg(CX+d,.885,CX+d,.935,{k:"lane",e:.5});});
  L.lanes=[[CX-.054,.912],[CX,.912],[CX+.054,.912]];L.laneDiv=[CX-.081,CX-.027,CX+.027,CX+.081];
  /* 초롱 범퍼 3개 */
  L.bump=[[CX-.062,.775],[CX+.062,.775],[CX,.690]];
  L.bump.forEach(function(b,i){CIR.push({x:b[0],y:b[1],r:.028,k:"bump",id:i});});
  /* 도깨비 항아리(구멍): 뒤쪽을 둥글게 감싼 벽, 오른쪽 아래로 열림 */
  var px=-.226,py=.600,pr=.034;n=10;
  for(i=0;i<n;i++){a0=(55+180*i/n)*Math.PI/180;a1=(55+180*(i+1)/n)*Math.PI/180;seg(px+pr*Math.cos(a0),py+pr*Math.sin(a0),px+pr*Math.cos(a1),py+pr*Math.sin(a1),{k:"pot",e:.25});}
  L.pot=[px,py,pr];
  /* 항아리 뒤 지붕: 왼쪽 벽을 타고 내려온 공이 항아리 뒤에 끼지 않고 오른쪽으로 흘러내리게 */
  seg(-W2,.705,px+pr*Math.cos(55*Math.PI/180),py+pr*Math.sin(55*Math.PI/180),{k:"guide",e:.3});
  /* 간판 과녁 왼쪽 3 · 오른쪽 3 */
  [0,1].forEach(function(side){
    var wx=side?LANEX:-W2,fx=side?LANEX-.012:-W2+.012;
    seg(wx,.375,fx,.382,{k:"wall"});seg(fx,.508,wx,.515,{k:"wall"});
    for(i=0;i<3;i++)seg(fx,.382+.042*i,fx,.382+.042*(i+1),{k:"tg",id:side*3+i,e:.5});
  });
  L.tg=[];for(i=0;i<6;i++)L.tg.push([i<3?-W2+.012:LANEX-.012,.403+.042*(i%3),i<3?1:-1]);
  /* 바람개비(지나가면 돎): 양 끝 작은 기둥 */
  L.spin=[-.161,.700,.022];
  CIR.push({x:-.185,y:.700,r:.006,k:"post"},{x:-.137,y:.700,r:.006,k:"post"});
  /* 구름다리 들머리: 양옆 가드와 막힌 끝 */
  seg(.104,.560,.104,.660,{k:"guide"});seg(.154,.560,.154,.660,{k:"guide"});seg(.104,.660,.154,.660,{k:"guide",e:.2});
  L.ramp=[.104,.154,.560,.660];
  /* 구름다리 길(공이 실려 감): x, y, 높이 */
  var rp=[[.129,.61,.016],[.129,.70,.042],[.118,.79,.058],[.07,.838,.065],[-.02,.848,.07],[-.12,.835,.07],[-.195,.77,.065],[-.228,.66,.058],[-.232,.52,.045],[-.226,.40,.025],[-.208,.325,0]];
  var pts=[],len=[0],j,t;
  function cr(p0,p1,p2,p3,t){var t2=t*t,t3=t2*t;return .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3);}
  for(i=0;i<rp.length-1;i++){var p0=rp[Math.max(0,i-1)],p1=rp[i],p2=rp[i+1],p3=rp[Math.min(rp.length-1,i+2)];
    for(j=0;j<8;j++){t=j/8;pts.push([cr(p0[0],p1[0],p2[0],p3[0],t),cr(p0[1],p1[1],p2[1],p3[1],t),cr(p0[2],p1[2],p2[2],p3[2],t)]);}}
  pts.push(rp[rp.length-1].slice());
  for(i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  L.rail=pts;L.railLen=len;
  /* 미리 계산: 길이·방향 */
  SEG.forEach(function(s){var dx=s.bx-s.ax,dy=s.by-s.ay,l=Math.hypot(dx,dy);s.dx=dx/l;s.dy=dy/l;s.len=l;s.nx=-s.dy;s.ny=s.dx;
    s.x0=Math.min(s.ax,s.bx)-.03;s.x1=Math.max(s.ax,s.bx)+.03;s.y0=Math.min(s.ay,s.by)-.03;s.y1=Math.max(s.ay,s.by)+.03;});
  /* 판 위 불(그림 위에 켜지는 자리): 종류 k, 번호 i, 자리 x·y, 반지름 r, 색 c, 글 t */
  var I=[];
  L.lanes.forEach(function(p,i){I.push({k:"lane",i:i,x:p[0],y:p[1]-.002,r:.0125,c:"#ffd45a",t:"도깨비".charAt(i)});});
  for(i=0;i<5;i++)I.push({k:"mult",i:i,x:CX+(i-2)*.037,y:.335,r:.0125,c:"#5fe0ff",t:"x"+(i+2)});
  for(i=0;i<6;i++)I.push({k:"tg",i:i,x:L.tg[i][0]+L.tg[i][2]*.024,y:L.tg[i][1],r:.0085,c:"#ff8a4a",t:""});
  I.push({k:"open",i:0,x:-.168,y:.548,r:.019,c:"#ff6ad5",t:"개장"});
  for(i=0;i<3;i++)I.push({k:"ramp",i:i,x:.129,y:.535-.036*i,r:.0125,c:"#ffa53a",t:"▲"});
  I.push({k:"jack",i:0,x:.129,y:.422,r:.015,c:"#ffe27a",t:"★"});
  I.push({k:"extra",i:0,x:CX,y:.262,r:.0125,c:"#7dff9a",t:"+1"});
  I.push({k:"save",i:0,x:CX,y:.168,r:.015,c:"#7ab8ff",t:"♥"});
  I.push({k:"spin",i:0,x:L.spin[0],y:L.spin[1]-.034,r:.0095,c:"#ffffff",t:""});
  [0,1].forEach(function(sd){var S=sd?"R":"L";I.push({k:"in",i:sd,x:L["in"+S][0],y:L["in"+S][1],r:.008,c:"#ffd45a",t:""});I.push({k:"out",i:sd,x:L["out"+S][0],y:L["out"+S][1],r:.008,c:"#ff6a6a",t:""});});
  L.ins=I;L.medal=[CX,.455,.058];
  L.W2=W2;L.TOP=TOP;L.ARCY=ARCY;L.LANEX=LANEX;L.CX=CX;L.BR=BR;L.FLEN=FLEN;L.FRAD=FRAD;L.FREST=FREST;L.FUP=FUP;L.SH=[SHX,SHY];
})();

/* ── 한 판 ── */
function newBall(st){return {x:SHX,y:SHY,vx:0,vy:0,st:st||1,t:0,h:0,slow:0,id:0};}   /* st 1 발사 길에서 기다림 · 0 판 위 · 2 구름다리 · 3 항아리 속 */
function newRun(seed,opt){
  opt=opt||{};
  var R={seed:seed>>>0,rnd:rng((seed>>>0)*2654435761+7),f:0,balls:[newBall(1)],fl:[FREST,FREST],fw:[0,0],inL:0,inR:0,inP:0,
    ch:0,score:0,ballNo:1,total:opt.balls===5?5:BALLS,mult:1,lanes:[0,0,0],tg:[0,0,0,0,0,0],open:0,mb:0,jp:20000,save:0,extraUsed:0,
    bLv:0,cnt:{bump:0,tg:0,ramp:0},tot:{bump:0,tg:0,ramp:0,jack:0,pot:0,mb:0,lanes:0,spin:0,best:0},combo:0,comboT:0,skill:1,skillOn:1,
    pm:1,pc:0,ev:[],dead:0,bonusT:0,bid:1,auto:0,spinA:0,spinV:0,potQ:0,lit:{b:[0,0,0],sl:[0,0]},idle:0};
  return R;
}
function add(R,p,ev){p=Math.round(p*R.pm);R.score+=p;if(ev){ev.p=p;R.ev.push(ev);}return p;}
function inLane(b){return b.x>LANEX&&b.y<0.86;}

function step(R,inp){
  R.ev.length=0;
  if(R.dead) return;
  R.f++;
  var l=inp&&inp.l?1:0,r=inp&&inp.r?1:0,p=inp&&inp.p?1:0,i,b;
  /* 플리퍼 누름: 위쪽 길 불을 옆으로 옮김 */
  if(l&&!R.inL){R.ev.push({t:"flip",s:0});R.lanes.push(R.lanes.shift());}
  if(r&&!R.inR){R.ev.push({t:"flip",s:1});R.lanes.unshift(R.lanes.pop());}
  R.inL=l;R.inR=r;
  /* 발사대: 누르는 동안 힘이 차고, 떼면 쏨 */
  var wait=null;for(i=0;i<R.balls.length;i++){b=R.balls[i];if(b.st===1||(b.st===0&&inLane(b)&&b.y<.075&&Math.abs(b.vy)<.25)){wait=b;break;}}
  if(wait){
    if(R.auto>0){R.auto--;if(R.auto===0)launch(R,wait,.82+R.rnd()*.15);}
    else if(p){R.ch=Math.min(1,R.ch+DT/.85);}
    else if(R.inP&&R.ch>0){launch(R,wait,R.ch);R.ch=0;}
  }else R.ch=0;
  R.inP=p;
  if(R.save>0)R.save--;
  if(R.comboT>0){R.comboT--;if(!R.comboT)R.combo=0;}
  /* 물리 */
  for(var s=0;s<SUB;s++) sub(R,l,r);
  /* 바람개비 돌기(보이는 것만) */
  R.spinA+=R.spinV*DT;R.spinV*=.985;
  /* 공 빠짐 */
  for(i=R.balls.length-1;i>=0;i--){b=R.balls[i];
    if(b.st===0&&b.y<-0.035){R.balls.splice(i,1);drain(R,b);}
  }
  if(R.bonusT>0){R.bonusT--;if(R.bonusT===0)nextBall(R);}
}
function launch(R,b,c){b.st=0;b.x=SHX;b.y=Math.max(b.y,SHY);b.vx=0;b.vy=2.05+2.25*c;b.slow=0;R.ev.push({t:"launch",c:c});}
function playing(R){var n=0;for(var i=0;i<R.balls.length;i++)if(R.balls[i].st!==1||R.auto>0)n++;return n;}
function drain(R,b){
  R.ev.push({t:"drain",x:b.x});
  if(R.balls.length>=1){ if(R.mb&&R.balls.length===1){R.mb=0;R.ev.push({t:"mbend"});} return; }
  if(R.save>0||R.mbSave>R.f){R.balls.push(newBall(1));R.auto=70;R.ev.push({t:"save"});return;}
  R.mb=0;
  /* 공 끝: 보너스 */
  var bn=(R.cnt.tg*300+R.cnt.bump*20+R.cnt.ramp*1000)*R.mult;
  R.score+=bn;R.ev.push({t:"bonus",p:bn,m:R.mult});R.bonusT=Math.round(1.6/DT);
}
function nextBall(R){
  if(R.extra){R.extra=0;R.ev.push({t:"again"});}
  else R.ballNo++;
  if(R.ballNo>R.total){R.dead=1;R.ev.push({t:"over"});return;}
  R.mult=1;R.cnt={bump:0,tg:0,ramp:0};R.combo=0;R.comboT=0;R.skill=Math.floor(R.rnd()*3);R.skillOn=1;R.lanes=[0,0,0];
  R.balls.push(newBall(1));R.ev.push({t:"ball",n:R.ballNo});
}
function scored(R){R.skillOn=0;R.idle=0;}

function sub(R,l,r){
  var i,j,b,B=R.balls,k;
  /* 플리퍼 각도 */
  for(k=0;k<2;k++){var on=k?r:l,a=R.fl[k],w=on?FSPD:-FBACK,na=a+w*H;
    if(na>FUP){na=FUP;w=0;}if(na<FREST){na=FREST;w=0;}R.fl[k]=na;R.fw[k]=w;}
  for(i=0;i<B.length;i++){b=B[i];
    if(b.st===1){b.x=SHX;b.y=SHY-R.ch*.018;b.vx=b.vy=0;continue;}
    if(b.st===2){ /* 구름다리 위 */
      b.t+=H*(0.95+0.5*Math.sin(Math.min(1,b.t/L.railLen[L.railLen.length-1])*Math.PI));
      var len=L.railLen,tot=len[len.length-1];
      if(b.t>=tot){b.st=0;b.x=L.rail[L.rail.length-1][0];b.y=L.rail[L.rail.length-1][1];b.h=0;b.vx=.05;b.vy=-.55;continue;}
      var q=1;while(len[q]<b.t)q++;var u=(b.t-len[q-1])/(len[q]-len[q-1]),A=L.rail[q-1],C=L.rail[q];
      b.x=A[0]+(C[0]-A[0])*u;b.y=A[1]+(C[1]-A[1])*u;b.h=A[2]+(C[2]-A[2])*u;continue;
    }
    if(b.st===3){ /* 항아리 속 */
      b.x=L.pot[0];b.y=L.pot[1];b.t-=H;
      if(b.t<=0){b.st=0;b.vx=1.02+R.rnd()*.12;b.vy=-.82-R.rnd()*.1;b.x+=.012;b.y-=.010;b.cool=Math.round(.5/H);R.ev.push({t:"eject"});}
      continue;
    }
    b.vy-=GRAV*H;
    b.vx*=1-.06*H;b.vy*=1-.06*H;
    var sp=Math.hypot(b.vx,b.vy);if(sp>VMAX){b.vx*=VMAX/sp;b.vy*=VMAX/sp;}
    b.x+=b.vx*H;b.y+=b.vy*H;
    if(b.cool>0)b.cool--;
    collide(R,b,l,r);
    sensors(R,b);
    /* 멈춘 공 살짝 밀기(끼임 방지) */
    if(sp<.03&&!inLane(b)){b.slow++;if(b.slow>480*3){b.slow=0;var an=R.rnd()*6.283;b.vx+=Math.cos(an)*.5;b.vy+=.3+Math.abs(Math.sin(an))*.4;}}
    else b.slow=0;
  }
  /* 공끼리 */
  for(i=0;i<B.length;i++)for(j=i+1;j<B.length;j++){var p=B[i],q2=B[j];if(p.st||q2.st)continue;
    var dx=q2.x-p.x,dy=q2.y-p.y,d=Math.hypot(dx,dy);if(d>=2*BR||d<1e-6)continue;
    var nx=dx/d,ny=dy/d,ov=(2*BR-d)/2;p.x-=nx*ov;p.y-=ny*ov;q2.x+=nx*ov;q2.y+=ny*ov;
    var rv=(q2.vx-p.vx)*nx+(q2.vy-p.vy)*ny;if(rv<0){var jj=-(1+.9)*rv/2;p.vx-=jj*nx;p.vy-=jj*ny;q2.vx+=jj*nx;q2.vy+=jj*ny;}}
}
function bounce(b,nx,ny,e,svx,svy){
  var rvx=b.vx-(svx||0),rvy=b.vy-(svy||0),vn=rvx*nx+rvy*ny;
  if(vn>=0) return 0;
  if(vn>-.12)e=0;
  rvx-=(1+e)*vn*nx;rvy-=(1+e)*vn*ny;
  /* 스침 마찰 조금 */
  var tx=-ny,ty=nx,vt=rvx*tx+rvy*ty;rvx-=vt*.012*tx;rvy-=vt*.012*ty;
  b.vx=rvx+(svx||0);b.vy=rvy+(svy||0);
  return -vn;
}
function collide(R,b,l,r){
  var i,s,t,cx,cy,dx,dy,d,nx,ny,vn;
  for(i=0;i<SEG.length;i++){s=SEG[i];
    if(b.x<s.x0||b.x>s.x1||b.y<s.y0||b.y>s.y1)continue;
    t=(b.x-s.ax)*s.dx+(b.y-s.ay)*s.dy;if(t<0)t=0;else if(t>s.len)t=s.len;
    cx=s.ax+s.dx*t;cy=s.ay+s.dy*t;dx=b.x-cx;dy=b.y-cy;d=dx*dx+dy*dy;
    if(d>=BR*BR)continue;
    if(s.one){ if((b.x-s.ax)*s.nx+(b.y-s.ay)*s.ny<=0)continue; if(b.vx*s.nx+b.vy*s.ny>=0)continue; }
    d=Math.sqrt(d);if(d<1e-7){nx=s.nx;ny=s.ny;d=0;}else{nx=dx/d;ny=dy/d;}
    b.x+=nx*(BR-d);b.y+=ny*(BR-d);
    vn=bounce(b,nx,ny,s.e);
    if(vn<=0)continue;
    if(s.k==="sling"){ if(vn>.22&&t>s.len*.12&&t<s.len*.9){b.vx+=nx*1.55;b.vy+=ny*1.55;add(R,50,{t:"sling",s:s.id==="L"?0:1,x:cx,y:cy});scored(R);} }
    else if(s.k==="tg"){ if(vn>.18)target(R,s.id,cx,cy); }
    else if(vn>.7)R.ev.push({t:"wall",v:vn,k:s.k});
  }
  for(i=0;i<CIR.length;i++){s=CIR[i];dx=b.x-s.x;dy=b.y-s.y;d=dx*dx+dy*dy;var rr=s.r+BR;if(d>=rr*rr)continue;
    d=Math.sqrt(d)||1e-6;nx=dx/d;ny=dy/d;b.x+=nx*(rr-d);b.y+=ny*(rr-d);
    vn=bounce(b,nx,ny,s.k==="bump"?.6:.65);
    if(s.k==="bump"&&vn>.05){var out=b.vx*nx+b.vy*ny;if(out<1.45){b.vx+=nx*(1.45-out);b.vy+=ny*(1.45-out);}
      R.cnt.bump++;R.tot.bump++;R.pc++;add(R,100*(1+R.bLv),{t:"bump",i:s.id,x:s.x,y:s.y});scored(R);}
  }
  /* 플리퍼 */
  for(var k=0;k<2;k++){
    var pv=k?L.pivR:L.pivL,a=R.fl[k],fx=(k?-1:1)*Math.cos(a),fy=Math.sin(a);
    if(Math.abs(b.x-pv[0])>FLEN+.04||Math.abs(b.y-pv[1])>FLEN+.04)continue;
    t=(b.x-pv[0])*fx+(b.y-pv[1])*fy;if(t<0)t=0;else if(t>FLEN)t=FLEN;
    cx=pv[0]+fx*t;cy=pv[1]+fy*t;dx=b.x-cx;dy=b.y-cy;d=dx*dx+dy*dy;rr=BR+FRAD;if(d>=rr*rr)continue;
    d=Math.sqrt(d);if(d<1e-7){nx=-fy;ny=fx;d=0;}else{nx=dx/d;ny=dy/d;}
    b.x+=nx*(rr-d);b.y+=ny*(rr-d);
    var w=R.fw[k]*(k?-1:1),rx=cx-pv[0],ry=cy-pv[1];
    vn=bounce(b,nx,ny,.32,-w*ry,w*rx);
    if(vn>.9)R.ev.push({t:"fhit",v:vn});
  }
}
function target(R,id,x,y){
  scored(R);
  if(R.tg[id]){add(R,100,{t:"tg",i:id,x:x,y:y,d:1});return;}
  R.tg[id]=1;R.cnt.tg++;R.tot.tg++;R.pc++;add(R,500,{t:"tg",i:id,x:x,y:y});
  var s=id<3?0:3;
  if(R.tg[s]&&R.tg[s+1]&&R.tg[s+2])add(R,5000,{t:"bank",s:id<3?0:1,x:x,y:y+.02});
  if(R.tg[0]&&R.tg[1]&&R.tg[2]&&R.tg[3]&&R.tg[4]&&R.tg[5]){R.tg=[0,0,0,0,0,0];if(!R.mb&&!R.open){R.open=1;R.ev.push({t:"open"});}else add(R,10000,{t:"bank2",x:CX,y:.5});}
}
function sensors(R,b){
  var i,dx,dy,d;
  /* 위쪽 길 */
  if(b.y>.895&&b.y<.93&&b.vy<0){for(i=0;i<3;i++){if(Math.abs(b.x-L.lanes[i][0])<.02&&b.ln!==R.f>>6){
    b.ln=R.f>>6;
    if(R.skillOn&&R.skill===i){add(R,3000*R.ballNo,{t:"skill",x:b.x,y:b.y});}
    scored(R);
    if(R.lanes[i]){add(R,100,{t:"lane",i:i,x:b.x,y:b.y,d:1});}
    else{R.lanes[i]=1;add(R,300,{t:"lane",i:i,x:b.x,y:b.y});
      if(R.lanes[0]&&R.lanes[1]&&R.lanes[2]){R.lanes=[0,0,0];R.tot.lanes++;if(R.mult<6)R.mult++;if(R.bLv<2)R.bLv++;add(R,3000,{t:"lanes",m:R.mult,x:CX,y:.86});}}
    break;}}}
  /* 안길·바깥길 */
  if(b.vy<0&&b.y<.27&&b.y>.22&&b.io!==R.f>>7){
    var ax=Math.abs(b.x-CX);
    if(ax>.172&&ax<.203){b.io=R.f>>7;add(R,200,{t:"in",s:b.x<CX?0:1,x:b.x,y:b.y});}
    else if(ax>.207&&b.x<LANEX){b.io=R.f>>7;add(R,1000,{t:"out",s:b.x<CX?0:1,x:b.x,y:b.y});}
  }
  /* 바람개비 */
  if(Math.abs(b.x-L.spin[0])<L.spin[2]&&((b.py0<L.spin[1])!==(b.y<L.spin[1]))&&b.py0!==undefined){
    var n=Math.max(1,Math.min(12,Math.round(Math.abs(b.vy)*3.2)));R.tot.spin+=n;R.spinV+=(b.vy>0?1:-1)*Math.abs(b.vy)*22;add(R,100*n,{t:"spin",n:n,x:L.spin[0],y:L.spin[1]});scored(R);
  }
  b.py0=b.y;
  /* 구름다리 */
  if(b.x>L.ramp[0]&&b.x<L.ramp[1]&&b.y>.60&&b.y<.64&&b.vy>1.25){
    b.st=2;b.t=0;b.vx=b.vy=0;scored(R);
    R.cnt.ramp++;R.tot.ramp++;R.pc+=3;
    if(R.mb){R.tot.jack++;add(R,R.jp,{t:"jack",x:.129,y:.66});R.jp+=5000;}
    else{R.combo=R.comboT>0?Math.min(5,R.combo+1):1;R.comboT=Math.round(9/DT);add(R,2500*R.combo,{t:"ramp",c:R.combo,x:.129,y:.66});}
    if(R.tot.ramp===5&&!R.extraUsed){R.extraUsed=1;R.extra=1;R.ev.push({t:"extra"});}
    return;
  }
  /* 항아리 */
  if(!b.cool){dx=b.x-L.pot[0];dy=b.y-L.pot[1];d=Math.hypot(dx,dy);
    if(d<.026){var sp=Math.hypot(b.vx,b.vy);
      if(d<.013&&sp<1.6){b.st=3;b.t=HOLD_T;b.vx=b.vy=0;pot(R,b);}
      else{b.vx-=dx*38*H;b.vy-=dy*38*H;b.vx*=1-3*H;b.vy*=1-3*H;}
    }}
}
function pot(R,b){
  scored(R);R.tot.pot++;R.pc+=2;
  if(R.open){ /* 야시장 개장: 도깨비불 멀티볼 */
    R.open=0;R.mb=1;R.tot.mb++;R.jp=20000;R.mbSave=R.f+Math.round(MB_SAVE/DT);b.t=HOLD_T+.6;
    add(R,5000,{t:"mb",x:L.pot[0],y:L.pot[1]});
    for(var i=0;i<2;i++){var nb=newBall(3);nb.x=L.pot[0];nb.y=L.pot[1];nb.t=HOLD_T+1.4+i*.8;nb.id=++R.bid;R.balls.push(nb);}
    return;
  }
  var k=Math.floor(R.rnd()*4);
  add(R,1500,{t:"pot",x:L.pot[0],y:L.pot[1]});
  if(k===0){add(R,3000,{t:"gift",g:0});}
  else if(k===1){R.save=Math.max(R.save,Math.round(15/DT));R.ev.push({t:"gift",g:1});}
  else if(k===2){for(var j=0;j<6;j++)if(!R.tg[j]){target(R,j,L.tg[j][0],L.tg[j][1]);break;}R.ev.push({t:"gift",g:2});}
  else{if(R.mult<6)R.mult++;R.ev.push({t:"gift",g:3,m:R.mult});}
}
/* 공이 판 위에 올라온 뒤 처음 몇 초는 공 살리기 */
function afterLaunch(R){for(var i=0;i<R.ev.length;i++)if(R.ev[i].t==="launch"&&!R.mb&&R.balls.length===1)R.save=Math.max(R.save,Math.round(SAVE_T/DT));}
function stepAll(R,inp){step(R,inp);afterLaunch(R);if(R.score>R.tot.best)R.tot.best=R.score;}

/* ── 봇: 공이 플리퍼 가까이 내려오면 침. 수준이 낮을수록 늦거나 놓침 ── */
function bot(R,lv,rnd){
  var st=R.bot||(R.bot={l:0,r:0,p:0,pw:0,skip:{} }),i,b,out={l:0,r:0,p:0};
  var miss=lv===1?.30:lv===3?.04:.14,jit=lv===1?.020:lv===3?.004:.011;
  for(i=0;i<R.balls.length;i++){b=R.balls[i];
    if(b.st===1||(b.st===0&&inLane(b)&&b.y<.075&&Math.abs(b.vy)<.25)){
      if(R.auto>0)continue;
      if(!st.pw)st.pw=.72+rnd()*.28;
      if(R.ch<st.pw)out.p=1;else{out.p=0;st.pw=0;}
      continue;
    }
    if(b.st!==0||b.y>.27||b.y<.085||b.vy>.35)continue;
    var k=b.x<CX?0:1,pv=k?L.pivR:L.pivL,dxp=Math.abs(b.x-pv[0]);
    if(dxp>FLEN+.012)continue;
    /* 쉬는 플리퍼의 윗면 높이 */
    var yl=pv[1]+Math.sin(FREST)*(dxp/Math.cos(FREST))+FRAD+BR,dy=b.y-yl;
    var key=b.id+":"+k,sk=st.skip[key];
    if(dy<.05+Math.max(0,-b.vy)*.045&&dy>-.01){
      if(sk===undefined){sk=st.skip[key]=rnd()<miss?-1:Math.max(0,(rnd()-.5)*2*jit);}
      if(sk<0)continue;
      if(dy<.022+Math.max(0,-b.vy)*.02+sk&&dxp>.018){if(k)st.r=16;else st.l=16;}
    }else if(dy>.08)delete st.skip[key];
  }
  if(st.l>0){st.l--;out.l=1;}if(st.r>0){st.r--;out.r=1;}
  return out;
}
/* 점수 순위 */
function ranking(P){var ord=P.map(function(p,i){return i;}).sort(function(a,b){return (P[b].sc|0)-(P[a].sc|0);}),rk=[];
  ord.forEach(function(i,k){rk[i]=k>0&&(P[ord[k-1]].sc|0)===(P[i].sc|0)?rk[ord[k-1]]:k+1;});return rk;}

root.PB={DT:DT,BR:BR,L:L,SEG:SEG,CIR:CIR,newRun:newRun,step:stepAll,bot:bot,ranking:ranking,rng:rng,inLane:inLane,
  waiting:function(R){for(var i=0;i<R.balls.length;i++){var b=R.balls[i];if(b.st===1||(b.st===0&&inLane(b)&&b.y<.075&&Math.abs(b.vy)<.25))return true;}return false;}};
})(typeof window!=="undefined"?window:globalThis);
