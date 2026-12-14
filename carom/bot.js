/* 포켓볼 봇. 넣을 만한 길을 찾아 몇 가지를 미리 쳐 보고(phys.js), 가장 좋은 것을 고른 뒤 실력만큼 손을 떱니다.
   plan(g,lv,rnd) → {step():끝나면 true, out:친 값}. 나눠 계산하려고 한 번에 조금씩 돕니다. */
(function(root){
"use strict";
var PH=root.PPHYS||(typeof require!=="undefined"?require("./phys.js"):null),D=root.POOL||(typeof require!=="undefined"?require("./engine.js"):null);
var R=PH.R,ERR={1:.022,2:.009,3:.003},TRY={1:5,2:9,3:16};
function norm(x,y){var l=Math.sqrt(x*x+y*y)||1;return [x/l,y/l,l];}
function clear(b,x1,y1,x2,y2,skipA,skipB){
  var d=norm(x2-x1,y2-y1);
  for(var i=1;i<b.length;i++){if(!b[i]||i===skipA||i===skipB)continue;var ex=b[i][0]-x1,ey=b[i][1]-y1,al=ex*d[0]+ey*d[1];if(al<-R||al>d[2]+R)continue;al=al<0?0:al>d[2]?d[2]:al;var qx=ex-d[0]*al,qy=ey-d[1]*al;if(qx*qx+qy*qy<4*R*R*.97)return false;}
  return true;
}
/* 구멍에서 공을 넣으려 겨눌 자리(입구 안쪽) */
var AIM=PH.POCK.map(function(p){return p[0]?[p[0]*.975,p[1]*.955]:[0,p[1]*.98];});
function cands(g){
  if(D.carom(g.mode)) return [];
  var b=g.b,ok=D.legal(g),out=[],cue=b[0],sp=cue?[cue]:[];
  ok.forEach(function(t){
    var o=b[t];if(!o)return;
    AIM.forEach(function(a,k){
      var u=norm(a[0]-o[0],a[1]-o[1]);
      if(!clear(b,o[0],o[1],a[0],a[1],t,0)) return;
      if(k===1||k===4){if(Math.abs(u[1])<.45)return;}                 /* 옆 구멍은 너무 비스듬하면 못 넣음 */
      var gx=o[0]-u[0]*2*R,gy=o[1]-u[1]*2*R;
      if(Math.abs(gx)>PH.HX-R||Math.abs(gy)>PH.HY-R) return;
      var from=sp;
      if(g.hand){from=[];[.22,.4,.65].forEach(function(d){[0,.35,-.35].forEach(function(c){var vx=-u[0]-u[1]*c,vy=-u[1]+u[0]*c,n=norm(vx,vy),x=gx+n[0]*d,y=gy+n[1]*d;if(PH.canPlace(b,x,y,g.hand===2))from.push([x,y,1]);});});}
      from.forEach(function(c){
        var v=norm(gx-c[0],gy-c[1]),cut=v[0]*u[0]+v[1]*u[1];
        if(cut<.2||!clear(b,c[0],c[1],gx,gy,t,0)) return;
        var sc=cut*cut/(.25+v[2]*.5+u[2]*.8);
        out.push({sc:sc,dx:v[0],dy:v[1],need:(u[2]+v[2]*.5)/cut,cx:c[2]?c[0]:null,cy:c[2]?c[1]:null});
      });
    });
  });
  out.sort(function(a,c){return c.sc-a.sc;});
  return out;
}
function value(g,q){
  var h=JSON.parse(JSON.stringify(g)),si=g.cur;
  if(!D.shoot(h,q)) return -1e9;
  if(h.over) return h.win===si?1e4:-1e4;
  var v=0,L=h.last;
  if(L.foul) v-=60;
  if(h.cur===si) v+=100; else v-=h.hand?20:0;
  v+=L.pots.length*4;
  var c=cands(h),best=c.length?c[0].sc:0;                              /* 다음에 칠 사람의 쉬운 공 */
  v+=(h.cur===si?22:-14)*Math.min(1.5,best);
  return v;
}
/* 3구·4구 봇: 사방으로 여러 세기·회전으로 쳐 보고(PH.run), 점수가 나는 샷 가운데 조금 빗나가도 점수가 나는 것을 고릅니다 */
var CERR={1:.035,2:.016,3:.007},CTRY={1:140,2:380,3:800};
function planCarom(g,lv,rnd){
  D.table(g);
  var ci=D.cueOf(g),b=g.b,list=[],P={out:null},i,best=null,bv=-1e9,k=0,phase=0,good=[],ref=0,N=CTRY[lv]||420;
  var tg=D.legal(g),c=b[ci];
  for(i=0;i<N;i++){
    var t;
    if(i%3===0&&tg.length){var o=b[tg[i/3%tg.length|0]],cut=(rnd()-.5)*1.9*R*2,ex=o[0]-c[0],ey=o[1]-c[1],l=Math.sqrt(ex*ex+ey*ey)||1;t=Math.atan2(ey+ex/l*cut,ex-ey/l*cut);}   /* 목적구를 두께를 바꿔 가며 */
    else t=rnd()*6.2832;
    var q={dx:Math.cos(t),dy:Math.sin(t),p:.25+rnd()*.55,a:(rnd()-.5)*1.6,b:(rnd()-.5)*1.2};
    if(lv===3&&rnd()<.08){q.e=.5+rnd()*.4;q.a=(rnd()<.5?-1:1)*(.5+rnd()*.4);}                                /* 가끔 마세 */
    list.push(PH.clampIn(q));
  }
  function val(q){var r=PH.run(b,q,ci),j=D.judge(g.mode,ci,r.seq);return j.score?100:j.foul?-60:(j.hit?2:0)+(g.mode==="3"&&j.hit>1?j.at:0);}
  function turn(q,a){var c2=Math.cos(a),s2=Math.sin(a);return PH.clampIn(Object.assign({},q,{dx:q.dx*c2-q.dy*s2,dy:q.dx*s2+q.dy*c2}));}
  P.step=function(){
    if(P.out) return true;
    if(phase===0){
      if(k<list.length){var q=list[k++],v=val(q);if(v>=100)good.push({q:q,v:v});else if(v>bv){bv=v;best=q;}return false;}
      phase=1;good=good.slice(0,lv===1?4:12);return false;
    }
    if(phase===1&&ref<good.length){                                                   /* 조금 빗나가도 되는지 */
      var x=good[ref++],e=CERR[lv]*1.4;x.v+=(val(turn(x.q,e))>=100?30:0)+(val(turn(x.q,-e))>=100?30:0)+(val(Object.assign({},x.q,{p:x.q.p*1.06}))>=100?20:0);
      return false;
    }
    good.forEach(function(x){if(x.v>bv){bv=x.v;best=x.q;}});
    best=best||PH.clampIn({dx:1,dy:0,p:.4});
    var n=(rnd()+rnd()+rnd()+rnd()-2)*1.7*CERR[lv];
    P.out=PH.clampIn(Object.assign({},turn(best,n),{p:best.p*(1+(rnd()-.5)*CERR[lv]*6)}));return true;
  };
  return P;
}
function plan(g,lv,rnd){
  if(D.carom(g.mode)) return planCarom(g,lv,rnd);
  D.table(g);R=PH.R;
  var list=[],i,P={out:null};
  function place(q,c){if(c.cx!=null){q.cx=c.cx;q.cy=c.cy;}else if(g.hand){var f=g.hand===1&&g.b[0]&&PH.canPlace(g.b,g.b[0][0],g.b[0][1],false)?g.b[0]:PH.freeSpot(g.b);q.cx=f[0];q.cy=f[1];}return q;}
  if(g.brk){
    var y=(rnd()-.5)*.3,x=PH.HEAD-.05,d=norm(PH.FOOT-x-2*R,-y),e=(rnd()-.5)*(lv===1?.03:.012);
    P.out=PH.clampIn({dx:d[0]-d[1]*e,dy:d[1]+d[0]*e,p:.9+rnd()*.1,a:0,b:.1,cx:x,cy:y});P.step=function(){return true;};return P;
  }
  var cs=cands(g),N=TRY[lv]||9;
  for(i=0;i<cs.length&&list.length<N;i++){
    var c=cs[i],p0=Math.min(.7,.17+.15*c.need);
    list.push(place({dx:c.dx,dy:c.dy,p:p0,a:0,b:lv===1?0:(rnd()-.5)*1.2},c));
    if(lv===3&&i<5) list.push(place({dx:c.dx,dy:c.dy,p:Math.min(.9,p0*1.35),a:0,b:(rnd()-.5)*1.6},c));
  }
  /* 넣을 길이 없거나 모두 별로면: 사방으로 쳐 보고 파울이 아닌 것 */
  var extra=[];
  for(i=0;i<(lv===1?10:lv===2?24:48);i++){var t=(i+rnd())*6.2832/(lv===1?10:lv===2?24:48);extra.push(place({dx:Math.cos(t),dy:Math.sin(t),p:.35+rnd()*.3,a:0,b:0},{cx:null}));}
  var ts=D.legal(g);if(g.b[0]&&!g.hand)ts.forEach(function(t){var o=g.b[t];if(o){var q=norm(o[0]-g.b[0][0],o[1]-g.b[0][1]);extra.unshift(place({dx:q[0],dy:q[1],p:.4,a:0,b:0},{cx:null}));}});
  var best=null,bv=-1e8,k=0,phase=0;
  P.step=function(){
    if(P.out) return true;
    if(k<list.length){var q=PH.clampIn(list[k++]),v=value(g,q);if(v>bv){bv=v;best=q;}return false;}
    if(!phase&&bv<30){phase=1;list=extra;k=0;return false;}
    var e=ERR[lv]||.009,n=(rnd()+rnd()+rnd()+rnd()-2)*1.7*e;
    best=best||PH.clampIn(place({dx:1,dy:.1,p:.4},{cx:null}));
    var w=Object.assign({},best,{dx:best.dx-best.dy*n,dy:best.dy+best.dx*n,p:best.p*(1+(rnd()-.5)*e*10)});
    P.out=PH.clampIn(w);return true;
  };
  return P;
}
var API={plan:plan,cands:cands};
if(typeof module!=="undefined"&&module.exports) module.exports=API;
root.POOLBOT=API;
})(typeof window!=="undefined"?window:globalThis);
