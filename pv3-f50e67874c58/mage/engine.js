/* 견습 마법사의 할로윈 밤 · 규칙(로그라이크 생존). 그림·소리 없이 계산만 합니다. window.SV
   ── 판 하나(R) ──
   끝없는 들판 위에서 영웅(1~4명)이 움직이면, 무기는 저절로 나갑니다. 적은 영웅 둘레 바깥에서 계속 몰려오고,
   쓰러진 적이 떨군 사탕(경험치)을 모으면 다 같이 레벨이 오르고, 레벨마다 강화 카드 3장 중 하나를 고릅니다.
   정한 시간(5분·10분)을 버티면 이깁니다. 같이 하기에서는 쓰러진 동료 곁에 3초 서 있으면 다시 일으킵니다.
   같이 하기에서는 방장 기기만 이 계산을 돌리고(적·무기·조각), 각 영웅의 위치는 그 사람 기기가 정해 보냅니다. */
(function(){
"use strict";
var TAU=Math.PI*2;
/* 마법 5종 · 마법 도구 7종 */
var WEAP={
  bolt :{n:"불꽃 화살",d:"가장 가까운 적에게 불꽃을 쏴요",max:5},
  orbit:{n:"별 구슬",d:"내 둘레를 도는 별이 닿은 적을 쳐요",max:5},
  pulse:{n:"바람 고리",d:"잠깐마다 둘레로 바람이 퍼져 적을 밀어내요",max:5},
  swarm:{n:"종이새",d:"적을 따라 날아가는 종이새를 접어 날려요",max:5},
  trail:{n:"얼음 발자국",d:"지나간 자리에 차가운 얼음이 남아 적을 다치게 해요",max:5}
};
var PASS={
  might:{n:"반짝 지팡이",d:"모든 마법 피해 +12%",max:5},
  haste:{n:"모래시계",d:"마법 대기 시간 −8%",max:5},
  swift:{n:"빗자루 신발",d:"이동 속도 +8%",max:5},
  vigor:{n:"따뜻한 수프",d:"최대 체력 +20, 그만큼 회복",max:5},
  magnet:{n:"사탕 자석",d:"사탕 줍는 거리 +30%",max:5},
  regen:{n:"허브차",d:"초당 체력 +0.4",max:5},
  armor:{n:"두꺼운 망토",d:"받는 피해 −8%",max:5}
};
var MAXW=4,MAXPS=4;
/* 적: a 호박 꼬마, b 박쥐, c 허수아비, e 유령 대장(강한 적), z 심술 마녀(우두머리). r 반지름, hp, sp 속도, dm 닿으면 초당 피해, xp, sc 점수 */
var FOE={
  a:{r:.45,hp:8,sp:2.0,dm:10,xp:1,sc:1},
  b:{r:.35,hp:6,sp:3.3,dm:7,xp:1,sc:1},
  c:{r:.75,hp:46,sp:1.35,dm:16,xp:4,sc:4},
  e:{r:1.1,hp:420,sp:1.8,dm:22,xp:30,sc:30},
  z:{r:1.6,hp:3600,sp:2.1,dm:30,xp:0,sc:300}
};
var DIFF={1:{hp:.75,n:.8,dm:.7},2:{hp:1,n:1,dm:1},3:{hp:1.35,n:1.25,dm:1.3}};
var HERO_R=.45,HP0=100,SPD0=4.4,PICK0=2.3,MAXE=230,MAXX=320;

function rnd(R){R.sd=(R.sd*1664525+1013904223)>>>0;return R.sd/4294967296;}
function need(lv){return Math.floor(4+lv*2.4+Math.pow(lv,1.38));}

/* 새 판. P: [{id,name,bot,hero}], o: {min 시간(분), lv 난이도, seed} */
function newRun(P,o){
  o=o||{};
  var R={t:0,end:(o.min||10)*60,lv:DIFF[o.lv]?o.lv:2,sd:(o.seed>>>0)||12345,
    H:[],E:[],B:[],Z:[],X:[],eid:1,spawnAcc:0,xp:0,tlv:1,need:need(1),kills:0,over:false,win:false,elites:{},boss:false,ev:[]};
  P.forEach(function(p,i){
    var a=i/Math.max(1,P.length)*TAU,h={id:p.id,name:p.name,bot:p.bot||0,x:Math.cos(a)*1.2,y:Math.sin(a)*1.2,mx:0,my:0,fx:1,fy:0,
      hp:HP0,mhp:HP0,down:false,rev:0,W:{},Ps:{},cd:{},pend:0,offer:null,kills:0,dmg:0,inv:0,trailAcc:0,hurtT:0,gone:false};
    h.W[STARTW[p.hero]||"bolt"]=1;
    R.H.push(h);
  });
  return R;
}
var STARTW={0:"bolt",1:"pulse",2:"swarm"};

/* 영웅 능력치 */
function stat(h,k){
  var p=h.Ps;
  switch(k){
    case "dmg":return 1+.12*(p.might||0);
    case "cd":return Math.pow(.92,p.haste||0);
    case "spd":return SPD0*(1+.08*(p.swift||0));
    case "pick":return PICK0*(1+.3*(p.magnet||0));
    case "regen":return .4*(p.regen||0);
    case "arm":return Math.pow(.92,p.armor||0);
  }
  return 1;
}
/* 무기 레벨별 수치 */
function wv(k,l){
  switch(k){
    case "bolt":return {cd:[.85,.78,.7,.6,.5][l-1],dmg:[11,13,15,18,22][l-1],n:[1,2,2,3,3][l-1],pierce:[1,1,1,2,2][l-1],sp:13};
    case "orbit":return {n:[2,2,3,4,5][l-1],r:[1.7,1.8,1.9,2.0,2.2][l-1],dmg:[7,9,10,12,15][l-1],w:[2.6,2.8,3,3.2,3.5][l-1],hit:.45};
    case "pulse":return {cd:[2.6,2.4,2.2,2,1.7][l-1],r:[2.5,2.8,3.1,3.5,4][l-1],dmg:[13,16,20,24,30][l-1],kb:2.2};
    case "swarm":return {cd:[1.4,1.3,1.2,1.05,.9][l-1],n:[2,3,3,4,5][l-1],dmg:[8,9,11,13,16][l-1],sp:7.2,life:3};
    case "trail":return {every:.55,life:[2.6,2.9,3.2,3.5,4][l-1],r:[.9,1,1.15,1.3,1.5][l-1],dps:[12,15,18,22,27][l-1]};
  }
}

/* ── 격자: 적 찾기를 빠르게 ── */
var CELL=2;
function grid(R){
  var g={};R.E.forEach(function(e,i){var k=Math.floor(e.x/CELL)+","+Math.floor(e.y/CELL);(g[k]||(g[k]=[])).push(e);});R.grid=g;
}
function near(R,x,y,r,f){
  var g=R.grid,x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),y0=Math.floor((y-r)/CELL),y1=Math.floor((y+r)/CELL),i,j,k,a,e;
  for(i=x0;i<=x1;i++)for(j=y0;j<=y1;j++){a=g[i+","+j];if(!a)continue;for(k=0;k<a.length;k++){e=a[k];if(e.hp>0){var dx=e.x-x,dy=e.y-y,rr=r+e.r;if(dx*dx+dy*dy<=rr*rr)f(e);}}}
}
function nearest(R,x,y,max,skip){
  var best=null,bd=max*max;
  R.E.forEach(function(e){if(e.hp<=0||(skip&&skip[e.id]))return;var dx=e.x-x,dy=e.y-y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=e;}});
  return best;
}
function hurt(R,e,d,s,kx,ky){
  if(e.hp<=0)return;
  e.hp-=d;e.hf=.18;
  var h=R.H[s];if(h)h.dmg+=d;
  if(kx||ky){var m=FOE[e.k].r>1?.25:1;e.kx=(e.kx||0)+kx*m;e.ky=(e.ky||0)+ky*m;}
  if(e.hp<=0){
    R.kills++;if(h)h.kills++;
    R.ev.push({k:"die",x:e.x,y:e.y,t:e.k});
    var xp=FOE[e.k].xp;
    if(xp)dropXP(R,e.x,e.y,xp);
    if(e.k==="z"){R.ev.push({k:"boss"});R.bossDown=true;}
  }
}
function dropXP(R,x,y,v){
  if(R.X.length>=MAXX){/* 너무 많으면 가장 가까운 조각에 합침 */
    var b=R.X[0],bd=1e9;R.X.forEach(function(g){var d=(g.x-x)*(g.x-x)+(g.y-y)*(g.y-y);if(d<bd){bd=d;b=g;}});b.v+=v;return;}
  R.X.push({x:x,y:y,v:v,m:0});
}
function alive(R){return R.H.filter(function(h){return !h.down&&!h.gone;});}

/* ── 적 나오기 ── */
function spawn(R,dt){
  var t=R.t,D=DIFF[R.lv],live=alive(R);if(!live.length)return;
  var np=R.H.filter(function(h){return !h.gone;}).length,mul=D.n*(1+.55*(np-1));
  var rate=(.9+t/40+Math.pow(t/60,1.7)*.22)*mul;            /* 1초에 나오는 수 */
  R.spawnAcc+=rate*dt;
  var hpm=D.hp*(1+t/170+Math.pow(t/300,2)*.6)*(1+.3*(np-1));
  while(R.spawnAcc>=1){
    R.spawnAcc-=1;if(R.E.length>=MAXE)break;
    var r=rnd(R),k=t<40?"a":r<.16&&t>70?"c":r<.45&&t>25?"b":"a";
    put(R,k,live[Math.floor(rnd(R)*live.length)],hpm);
  }
  /* 강한 적: 시간의 1/3, 2/3 쯤. 마지막 90초 전에는 우두머리 */
  [1/3,2/3].forEach(function(f,i){var at=Math.floor(R.end*f);if(t>=at&&!R.elites[i]){R.elites[i]=1;put(R,"e",live[0],hpm);R.ev.push({k:"elite"});}});
  if(!R.boss&&t>=R.end-90){R.boss=true;put(R,"z",live[0],D.hp*(1+.5*(np-1)));R.ev.push({k:"bossin"});}
}
function put(R,k,h,hpm){
  var a=rnd(R)*TAU,d=15+rnd(R)*3,F=FOE[k];
  R.E.push({id:R.eid++,k:k,x:h.x+Math.cos(a)*d,y:h.y+Math.sin(a)*d,hp:F.hp*hpm,mhp:F.hp*hpm,r:F.r,kx:0,ky:0,hf:0,oh:{}});
}

/* ── 한 걸음 ── */
function step(R,dt){
  if(R.over)return R.ev;
  R.t+=dt;var D=DIFF[R.lv],i,j;
  /* 영웅 움직임(mx,my 는 -1~1). 원격 영웅은 바깥에서 x,y 를 직접 넣고 mx=my=0 */
  R.H.forEach(function(h){
    if(h.gone)return;
    if(h.inv>0)h.inv-=dt;if(h.hurtT>0)h.hurtT-=dt;
    if(h.down)return;
    var l=Math.hypot(h.mx,h.my);
    if(l>.05){var k=Math.min(1,l)/l,sp=stat(h,"spd");h.x+=h.mx*k*sp*dt;h.y+=h.my*k*sp*dt;h.fx=h.mx/l;h.fy=h.my/l;}
    var rg=stat(h,"regen");if(rg)h.hp=Math.min(h.mhp,h.hp+rg*dt);
  });
  spawn(R,dt);
  grid(R);
  /* 적: 가장 가까운 서 있는 영웅에게 감. 서로 겹치지 않게 살짝 밀어냄 */
  var live=alive(R);
  R.E.forEach(function(e){
    if(e.hp<=0)return;
    var tg=null,bd=1e9;live.forEach(function(h){var d=(h.x-e.x)*(h.x-e.x)+(h.y-e.y)*(h.y-e.y);if(d<bd){bd=d;tg=h;}});
    var F=FOE[e.k],sp=F.sp*(e.hf>0?.55:1);
    if(tg){var dx=tg.x-e.x,dy=tg.y-e.y,d=Math.sqrt(bd)||1;e.x+=dx/d*sp*dt;e.y+=dy/d*sp*dt;
      /* 너무 멀어진 적은 앞쪽으로 다시 데려옴 */
      if(d>26&&e.k!=="z"&&e.k!=="e"){var a=Math.atan2(tg.my||dy,tg.mx||dx)+(rnd(R)-.5)*1.4;e.x=tg.x+Math.cos(a)*15;e.y=tg.y+Math.sin(a)*15;}
    }
    if(e.kx||e.ky){e.x+=e.kx*dt*6;e.y+=e.ky*dt*6;var f=Math.exp(-dt*8);e.kx*=f;e.ky*=f;if(Math.abs(e.kx)<.01)e.kx=0;if(Math.abs(e.ky)<.01)e.ky=0;}
    if(e.hf>0)e.hf-=dt;
  });
  /* 밀어내기 (격자 이웃끼리) */
  R.E.forEach(function(e){
    if(e.hp<=0)return;
    near(R,e.x,e.y,e.r,function(o){
      if(o===e)return;var dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy)||.01,ov=e.r+o.r-d;
      if(ov>0){var w=FOE[o.k].r/(FOE[o.k].r+FOE[e.k].r)*.5;e.x+=dx/d*ov*w;e.y+=dy/d*ov*w;}
    });
  });
  /* 적이 영웅에 닿으면 피해 */
  live.forEach(function(h,si){
    var s=R.H.indexOf(h),tot=0;
    near(R,h.x,h.y,HERO_R,function(e){tot+=FOE[e.k].dm;});
    if(tot>0&&h.inv<=0){
      var d=tot*dt*D.dm*stat(h,"arm");h.hp-=d;if(h.hurtT<=0){h.hurtT=.35;R.ev.push({k:"hurt",s:s});}
      if(h.hp<=0){h.hp=0;h.down=true;h.rev=0;R.ev.push({k:"down",s:s});}
    }
  });
  /* 무기 */
  R.H.forEach(function(h,s){if(!h.down&&!h.gone)fire(R,h,s,dt);});
  /* 날아가는 것 */
  for(i=R.B.length-1;i>=0;i--){
    var b=R.B[i];b.life-=dt;
    if(b.k==="swarm"){
      var tg=b.tg&&b.tg.hp>0?b.tg:(b.tg=nearest(R,b.x,b.y,9));
      if(tg){var ax=tg.x-b.x,ay=tg.y-b.y,al=Math.hypot(ax,ay)||1,tv=b.sp;b.vx+=(ax/al*tv-b.vx)*Math.min(1,dt*5);b.vy+=(ay/al*tv-b.vy)*Math.min(1,dt*5);}
    }
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    var hitOne=null;
    near(R,b.x,b.y,.25,function(e){if(!hitOne&&!b.hit[e.id])hitOne=e;});
    if(hitOne){b.hit[hitOne.id]=1;var bl=Math.hypot(b.vx,b.vy)||1;hurt(R,hitOne,b.dmg,b.s,b.vx/bl*.6,b.vy/bl*.6);R.ev.push({k:"hit",x:b.x,y:b.y});b.pierce--;}
    if(b.life<=0||b.pierce<=0)R.B.splice(i,1);
  }
  /* 덩굴 자리 */
  for(i=R.Z.length-1;i>=0;i--){
    var z=R.Z[i];z.life-=dt;z.tick-=dt;
    if(z.tick<=0){z.tick=.25;near(R,z.x,z.y,z.r,function(e){hurt(R,e,z.dps*.25,z.s,0,0);});}
    if(z.life<=0)R.Z.splice(i,1);
  }
  /* 죽은 적 치우기 */
  if(R.E.some(function(e){return e.hp<=0;}))R.E=R.E.filter(function(e){return e.hp>0;});
  /* 사탕: 가까우면 끌려옴 → 닿으면 경험치 */
  for(i=R.X.length-1;i>=0;i--){
    var g=R.X[i],got=false;
    for(j=0;j<live.length;j++){
      var h=live[j],dx=h.x-g.x,dy=h.y-g.y,d=Math.hypot(dx,dy),pk=stat(h,"pick");
      if(d<pk||g.m){g.m=1;var v=Math.min(d,(9+d*3)*dt);g.x+=dx/(d||1)*v;g.y+=dy/(d||1)*v;}
      if(d<HERO_R+.25){got=true;break;}
    }
    if(got){R.X.splice(i,1);gainXP(R,g.v);}
  }
  /* 쓰러진 동료 일으키기 */
  R.H.forEach(function(h,s){
    if(!h.down||h.gone)return;
    var by=live.some(function(o){return Math.hypot(o.x-h.x,o.y-h.y)<1.6;});
    h.rev=by?h.rev+dt:Math.max(0,h.rev-dt*.5);
    if(h.rev>=3){h.down=false;h.hp=h.mhp*.4;h.inv=2;h.rev=0;R.ev.push({k:"up",s:s});}
  });
  /* 끝 */
  if(!alive(R).length){R.over=true;R.win=false;R.ev.push({k:"over"});}
  else if(R.t>=R.end){R.over=true;R.win=true;R.ev.push({k:"over"});}
  return R.ev;
}
function gainXP(R,v){
  R.xp+=v;
  while(R.xp>=R.need){
    R.xp-=R.need;R.tlv++;R.need=need(R.tlv);
    R.H.forEach(function(h,s){if(!h.gone){h.pend++;if(!h.offer)h.offer=offer(R,h);}});
    R.ev.push({k:"lv"});
  }
}
function fire(R,h,s,dt){
  var cdm=stat(h,"cd"),dm=stat(h,"dmg");
  Object.keys(h.W).forEach(function(k){
    var l=h.W[k],v=wv(k,l);
    if(k==="orbit"){
      var a0=R.t*v.w;
      for(var i=0;i<v.n;i++){
        var a=a0+i/v.n*TAU,ox=h.x+Math.cos(a)*v.r,oy=h.y+Math.sin(a)*v.r;
        near(R,ox,oy,.35,function(e){var last=e.oh[s]||-9;if(R.t-last>=v.hit){e.oh[s]=R.t;hurt(R,e,v.dmg*dm,s,(e.x-h.x)*.15,(e.y-h.y)*.15);R.ev.push({k:"hit",x:ox,y:oy});}});
      }
      return;
    }
    if(k==="trail"){
      h.trailAcc+=dt;
      if(h.trailAcc>=v.every){h.trailAcc=0;R.Z.push({x:h.x,y:h.y,r:v.r,dps:v.dps*dm,life:v.life,max:v.life,tick:0,s:s});}
      return;
    }
    h.cd[k]=(h.cd[k]||0)-dt;
    if(h.cd[k]>0)return;
    if(k==="bolt"){
      var skip={},shot=0;
      for(var n=0;n<v.n;n++){
        var e=nearest(R,h.x,h.y,12,skip);
        var dx,dy;
        if(e){skip[e.id]=1;dx=e.x-h.x;dy=e.y-h.y;}else if(n===0&&R.E.length){dx=h.fx;dy=h.fy;}else break;
        var d=Math.hypot(dx,dy)||1;
        R.B.push({k:"bolt",x:h.x,y:h.y,vx:dx/d*v.sp,vy:dy/d*v.sp,dmg:v.dmg*dm,pierce:v.pierce,life:1.1,s:s,hit:{}});shot++;
      }
      h.cd[k]=shot?v.cd*cdm:.2;
    }else if(k==="pulse"){
      if(!nearest(R,h.x,h.y,v.r+1)){h.cd[k]=.25;return;}
      near(R,h.x,h.y,v.r,function(e){var dx=e.x-h.x,dy=e.y-h.y,d=Math.hypot(dx,dy)||1;hurt(R,e,v.dmg*dm,s,dx/d*v.kb,dy/d*v.kb);});
      R.ev.push({k:"pulse",x:h.x,y:h.y,r:v.r,s:s});
      h.cd[k]=v.cd*cdm;
    }else if(k==="swarm"){
      if(!R.E.length){h.cd[k]=.3;return;}
      for(var m=0;m<v.n;m++){var a=rnd(R)*TAU;R.B.push({k:"swarm",x:h.x,y:h.y,vx:Math.cos(a)*4,vy:Math.sin(a)*4,sp:v.sp,dmg:v.dmg*dm,pierce:1,life:v.life,s:s,hit:{}});}
      h.cd[k]=v.cd*cdm;
    }
  });
}

/* ── 강화 카드 ── */
function offer(R,h){
  var pool=[];
  var nw=Object.keys(h.W).length,np=Object.keys(h.Ps).length;
  Object.keys(WEAP).forEach(function(k){var l=h.W[k]||0;if(l?l<WEAP[k].max:nw<MAXW)pool.push("w:"+k);});
  Object.keys(PASS).forEach(function(k){var l=h.Ps[k]||0;if(l?l<PASS[k].max:np<MAXPS)pool.push("p:"+k);});
  var out=[];
  while(out.length<3&&pool.length){var i=Math.floor(rnd(R)*pool.length);out.push(pool.splice(i,1)[0]);}
  while(out.length<3)out.push(out.indexOf("x:heal")<0?"x:heal":"x:gold");
  return out;
}
function pick(R,s,id){
  var h=R.H[s];if(!h||!h.offer||h.offer.indexOf(id)<0)return false;
  var p=id.split(":");
  if(p[0]==="w")h.W[p[1]]=(h.W[p[1]]||0)+1;
  else if(p[0]==="p"){h.Ps[p[1]]=(h.Ps[p[1]]||0)+1;if(p[1]==="vigor"){h.mhp+=20;h.hp+=20;}}
  else if(p[1]==="heal")h.hp=Math.min(h.mhp,h.hp+h.mhp*.3);
  else if(p[1]==="gold")h.bonus=(h.bonus||0)+25;
  h.pend--;h.offer=h.pend>0?offer(R,h):null;
  return true;
}
function cardInfo(id,h){
  var p=id.split(":"),T=p[0]==="w"?WEAP:p[0]==="p"?PASS:null;
  if(!T)return p[1]==="heal"?{n:"호박 파이",d:"체력 30% 회복",lv:0,kind:"x"}:{n:"사탕 주머니",d:"점수 +25",lv:0,kind:"x"};
  var cur=h?(p[0]==="w"?h.W[p[1]]:h.Ps[p[1]])||0:0;
  return {n:T[p[1]].n,d:T[p[1]].d,lv:cur+1,max:T[p[1]].max,kind:p[0],key:p[1],isNew:!cur};
}
/* 봇 영웅(같이 하기에서 봇 자리): 가장 가까운 적 무리에서 떨어지고, 사탕 쪽으로 감 */
function botMove(R,h){
  var ax=0,ay=0;
  R.E.forEach(function(e){var dx=h.x-e.x,dy=h.y-e.y,d2=dx*dx+dy*dy;if(d2<36){var w=1/(d2+.3);ax+=dx*w;ay+=dy*w;}});
  var g=null,bd=196;R.X.forEach(function(x){var d=(x.x-h.x)*(x.x-h.x)+(x.y-h.y)*(x.y-h.y);if(d<bd){bd=d;g=x;}});
  if(g){var gd=Math.sqrt(bd)||1;ax+=(g.x-h.x)/gd*1.1;ay+=(g.y-h.y)/gd*1.1;}
  var down=R.H.filter(function(o){return o.down&&!o.gone;})[0];
  if(down){var dd=Math.hypot(down.x-h.x,down.y-h.y)||1;ax+=(down.x-h.x)/dd*1.2;ay+=(down.y-h.y)/dd*1.2;}
  /* 동료와 너무 떨어지지 않게 */
  var mates=R.H.filter(function(o){return o!==h&&!o.gone&&!o.down&&!o.bot;});
  if(mates.length){var cx=0,cy=0;mates.forEach(function(o){cx+=o.x;cy+=o.y;});cx/=mates.length;cy/=mates.length;var md=Math.hypot(cx-h.x,cy-h.y);if(md>5){ax+=(cx-h.x)/md*(md-5)*.3;ay+=(cy-h.y)/md*(md-5)*.3;}}
  var l=Math.hypot(ax,ay);
  if(l<.05){var t=R.t*.4+R.H.indexOf(h);ax=Math.cos(t);ay=Math.sin(t);l=1;}
  h.mx=ax/l;h.my=ay/l;
}
/* 결과: 점수 = 쓰러뜨린 수 + 버틴 초/2 + 레벨×10 (+이기면 200, 우두머리 쓰러뜨리면 300) */
function score(R,s){
  var h=R.H[s];return Math.round(h.kills+Math.min(R.t,R.end)/2+R.tlv*10+(R.win?200:0)+(R.bossDown?300:0)+(h.bonus||0));
}
function ranking(R){
  var a=R.H.map(function(h,s){return {s:s,sc:score(R,s)};}).sort(function(x,y){return y.sc-x.sc;});
  a.forEach(function(r,i){r.rank=i&&a[i-1].sc===r.sc?a[i-1].rank:i+1;});return a;
}
/* 화면에 줄 모양(별 구슬 자리 포함) */
function orbs(R){
  var o=[];R.H.forEach(function(h){if(h.down||h.gone||!h.W.orbit)return;var v=wv("orbit",h.W.orbit),a0=R.t*v.w;for(var i=0;i<v.n;i++){var a=a0+i/v.n*TAU;o.push([h.x+Math.cos(a)*v.r,h.y+Math.sin(a)*v.r]);}});
  return o;
}
window.SV={orbs:orbs,WEAP:WEAP,PASS:PASS,FOE:FOE,DIFF:DIFF,HERO_R:HERO_R,STARTW:STARTW,newRun:newRun,step:step,pick:pick,offer:offer,cardInfo:cardInfo,
  botMove:botMove,score:score,ranking:ranking,wv:wv,stat:stat,need:need};
})();
