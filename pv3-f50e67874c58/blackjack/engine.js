/* 블랙잭 규칙(화면 없음). 예전 2D 블랙잭의 규칙·숫자를 그대로 옮겼습니다.
   1~4명이 딜러와 겨룸. 모두 1,000칩으로 시작해 6라운드 뒤 칩이 많은 순서로 순위.
   한 라운드: 베팅(10~500) → 두 장씩(딜러 한 장은 가림) → 차례로 히트/스탠드/더블 → 딜러는 17 이상에서 멈춤. 두 장 21(블랙잭)은 1.5배.
   칩은 판마다 새로 받는 놀이용 숫자이고 현금 가치가 없습니다. */
(function(){
"use strict";
var C={rounds:6,bets:[10,50,100,200],min:10,max:500,start:1000,betMs:20000,turnMs:25000,showMs:5200};
var SU=["S","H","D","C"],RK=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
function rnd(n){var a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a);}while(a[0]>=lim);return a[0]%n;}
function deck(n){var d=[],k,i,j,t;for(k=0;k<n;k++)SU.forEach(function(s){RK.forEach(function(r){d.push(s+r+(k?"*":""));});});for(i=d.length-1;i>0;i--){j=rnd(i+1);t=d[i];d[i]=d[j];d[j]=t;}return d;}
function rank(c){return c.replace("*","").slice(1);}
function val(c){var r=rank(c);return r==="A"?11:r==="K"||r==="Q"||r==="J"?10:+r;}
function total(cs){var t=0,a=0;cs.forEach(function(c){if(c==="??")return;var v=val(c);t+=v;if(v===11)a++;});while(t>21&&a){t-=10;a--;}return {t:t,soft:a>0};}
function ins(E){return E.order.filter(function(c){return !E.out[c];});}
function ev(E,k,text,who,x){E.en++;var e={i:E.en,k:k,text:text,who:who||null};for(var p in x)e[p]=x[p];E.ev.push(e);if(E.ev.length>8)E.ev.shift();}
function feat(E,c,id){var a=E.feats[c]||(E.feats[c]=[]);if(a.indexOf(id)<0)a.push(id);}
function clock(E,now,ms){E.dl=now+ms;E.lim=ms;E.tk++;E.botAt={};}
function create(players,now){
  var E={seq:0,en:0,ev:[],tk:0,feats:{},fs:{},order:[],names:{},chips:{},out:{},outN:0,round:0,phase:"",bets:{},hands:{},stat:{},dealer:[],reveal:false,turn:null,deck:[],dl:0,lim:0,res:{},hist:[],over:false,stepAt:0,botAt:{}};
  players.forEach(function(p){E.order.push(p.id);E.names[p.id]=p.name;E.chips[p.id]=C.start;});
  round(E,now);return E;
}
function round(E,now){
  E.round++;E.phase="bet";E.dbl={};E.allb={};E.bets={};E.hands={};E.stat={};E.dealer=[];E.reveal=false;E.turn=null;E.res={};
  if(E.deck.length<60)E.deck=deck(4);
  clock(E,now,C.betMs);ev(E,"round",E.round+"라운드 · 베팅해 주세요");
}
function deal(E,now){
  ins(E).forEach(function(c){if(!E.bets[c])E.bets[c]=Math.min(C.min,E.chips[c]);E.hands[c]=[E.deck.pop(),E.deck.pop()];E.stat[c]=total(E.hands[c]).t===21?"bj":"play";});
  E.dealer=[E.deck.pop(),E.deck.pop()];E.phase="turn";ev(E,"deal","카드를 나눠 줬어요");next(E,null,now);
  E.dl+=1500;
}
function next(E,after,now){
  var l=ins(E),i=after?E.order.indexOf(after)+1:0;
  for(;i<E.order.length;i++){var c=E.order[i];if(l.indexOf(c)>=0&&E.stat[c]==="play"){E.turn=c;clock(E,now,C.turnMs);return;}}
  E.turn=null;E.phase="dealer";E.reveal=true;E.stepAt=now+1300;E.lim=0;E.tk++;ev(E,"dealer","딜러 차례예요");
}
function settle(E,now){
  var d=total(E.dealer),dbj=d.t===21&&E.dealer.length===2,h={};
  ins(E).forEach(function(c){
    var v=total(E.hands[c]).t,b=E.bets[c],s=E.stat[c],w=0,why="";
    if(s==="bust"){w=-b;why="버스트";}
    else if(s==="bj"){if(dbj)why="무승부";else{w=Math.floor(b*1.5);why="블랙잭!";}}
    else if(dbj){w=-b;why="딜러 블랙잭";}
    else if(d.t>21){w=b;why="딜러 버스트";}
    else if(v>d.t){w=b;why="승";}else if(v<d.t){w=-b;why="패";}else why="무승부";
    E.chips[c]+=w;E.res[c]={d:w,why:why};h[c]=w;
    var f=E.fs[c]||(E.fs[c]={streak:0,lost:0,n:0});f.n++;
    if(w>0){f.streak++;if(s==="bj")feat(E,c,"bj_natural");if(E.dbl[c])feat(E,c,"bj_double_win");if(E.hands[c].length>=5)feat(E,c,"bj_five");if(E.allb[c])feat(E,c,"bj_allin_win");if(f.streak>=4)feat(E,c,"bj_streak4");}
    else if(w<0){f.streak=0;f.lost++;}
    if(E.hands[c].length>=3&&v===21)feat(E,c,"bj_21_3");
    if(E.chips[c]<=0){E.chips[c]=0;E.out[c]=++E.outN;}
  });
  E.hist.push(h);E.phase="settle";clock(E,now,C.showMs);E.lim=0;
  ev(E,"settle","딜러 "+(d.t>21?"버스트":d.t)+(dbj?" (블랙잭)":""));
}
function end(E){
  E.over=true;E.phase="over";E.turn=null;E.lim=0;
  E.order.forEach(function(c){if(E.chips[c]>=2000)feat(E,c,"bj_2000");var f=E.fs[c];if(f&&!f.lost&&f.n>=C.rounds&&!E.out[c])feat(E,c,"bj_perfect");});
  var f=final(E);ev(E,"win",f[0].name+"님이 칩 "+f[0].chips+"개로 1등!",f[0].id);
}
/* 칩 많은 순(같으면 같은 등수). 먼저 다 잃은 사람이 아래 */
function final(E){
  var l=E.order.map(function(c){return {id:c,name:E.names[c],chips:Math.max(0,E.chips[c]|0),out:E.out[c]||0,feats:(E.feats[c]||[]).slice(0,12)};});
  l.sort(function(a,b){return (a.out?1:0)-(b.out?1:0)||b.chips-a.chips||b.out-a.out;});
  l.forEach(function(x,i){var p=l[i-1];x.rank=i&&!x.out&&!p.out&&p.chips===x.chips?p.rank:i+1;});return l;
}
function pub(E){
  return JSON.parse(JSON.stringify({order:E.order,seq:E.seq,en:E.en,ev:E.ev,tk:E.tk,lim:E.lim,round:E.round,rounds:C.rounds,phase:E.phase,turn:E.turn,chips:E.chips,bets:E.bets,hands:E.hands,stat:E.stat,
    dealer:E.reveal?E.dealer:E.dealer.map(function(c,i){return i===1?"??":c;}),res:E.res,out:E.out,outN:E.outN,hist:E.hist,over:E.over}));
}
function act(E,id,a,now){
  if(E.over) return "게임이 끝났어요.";
  if(E.order.indexOf(id)<0||E.out[id]) return "x";
  if(a.k==="bet"){
    if(E.phase!=="bet"||E.bets[id]) return "x";
    var v=Math.floor(+a.v);if(!(v>=1&&v<=1e6)) return "x";
    v=Math.max(Math.min(C.min,E.chips[id]),Math.min(v,E.chips[id],C.max));E.bets[id]=v;if(v===E.chips[id]&&v>=100)E.allb[id]=true;
    ev(E,"bet",E.names[id]+"님 "+v+"칩 베팅",id);
    if(ins(E).every(function(c){return E.bets[c];}))deal(E,now);
    return "";
  }
  if(E.phase!=="turn"||E.turn!==id) return "x";
  var h=E.hands[id],t;
  if(a.k==="stand"){E.stat[id]="stand";ev(E,"stand",E.names[id]+"님 스탠드 ("+total(h).t+")",id);next(E,id,now);return "";}
  if(a.k==="double"){
    if(h.length!==2) return "더블은 카드가 두 장일 때만 할 수 있어요.";
    if(E.chips[id]<E.bets[id]*2) return "칩이 모자라서 더블은 할 수 없어요.";
    E.bets[id]*=2;E.dbl[id]=true;h.push(E.deck.pop());t=total(h).t;E.stat[id]=t>21?"bust":"stand";
    ev(E,t>21?"bust":"double",E.names[id]+"님 더블! "+(t>21?"버스트":t),id);next(E,id,now);return "";
  }
  if(a.k!=="hit") return "x";
  h.push(E.deck.pop());t=total(h).t;
  if(t>21){E.stat[id]="bust";ev(E,"bust",E.names[id]+"님 버스트 ("+t+")",id);next(E,id,now);}
  else if(t===21){E.stat[id]="stand";ev(E,"hit",E.names[id]+"님 21!",id);next(E,id,now);}
  else{ev(E,"hit",E.names[id]+"님 히트 ("+t+")",id);clock(E,now,C.turnMs);}
  return "";
}
/* 나간 사람: 걸었던 칩을 잃고 탈락 */
function drop(E,id,now){
  if(E.over||E.order.indexOf(id)<0||E.out[id]) return false;
  E.chips[id]=0;E.out[id]=++E.outN;
  if(!ins(E).length){end(E);return true;}
  if(E.phase==="turn"&&E.turn===id){E.stat[id]="bust";next(E,id,now);}
  else if(E.phase==="bet"&&ins(E).every(function(c){return E.bets[c];}))deal(E,now);
  return true;
}
/* ── 봇 ── */
function botBet(E,c,lv){var ch=E.chips[c],v=lv===1?[10,50,50,100][rnd(4)]:Math.round(ch*(lv===3?.1:.06)/10)*10;return Math.max(10,Math.min(v,ch,C.max));}
function botMove(E,c,lv){
  var h=E.hands[c],o=total(h),t=o.t,up=val(E.dealer[0]),m;
  if(lv===1) return t<14||(t<16&&Math.random()<.5)?"hit":"stand";
  if(o.soft)m=t<=17?"hit":t===18?(up>=9?"hit":"stand"):"stand";
  else if(t<=11)m="hit";else if(t===12)m=up>=4&&up<=6?"stand":"hit";else if(t<=16)m=up<=6?"stand":"hit";else m="stand";
  if(lv===3&&h.length===2&&!o.soft&&(t===11||(t===10&&up<10))&&E.chips[c]>=E.bets[c]*2)m="double";
  if(lv===2&&t>=12&&t<=16&&Math.random()<.18)m=m==="hit"?"stand":"hit";
  return m;
}
/* o={lv(id)→0 사람|1~3 봇, gone(id)→자리 비움, solo} */
function tick(E,now,o){
  var ch=false,i,c,l;
  if(E.over) return false;
  if(E.phase==="bet"){
    l=ins(E);
    for(i=0;i<l.length;i++){c=l[i];if(E.bets[c])continue;
      if(o.lv(c)){if(!E.botAt[c])E.botAt[c]=now+700+Math.random()*1500;else if(now>=E.botAt[c]){act(E,c,{k:"bet",v:botBet(E,c,o.lv(c))},now);ch=true;if(E.phase!=="bet")return true;}}
      else if(!o.solo&&(now>E.dl||o.gone(c))){act(E,c,{k:"bet",v:C.min},now);ch=true;if(E.phase!=="bet")return true;}
    }
    return ch;
  }
  if(E.phase==="turn"){
    c=E.turn;
    if(o.lv(c)){if(!E.botAt[c])E.botAt[c]=now+1000+Math.random()*900+(E.ev[E.ev.length-1].k==="deal"?1400:0);else if(now>=E.botAt[c]){E.botAt={};act(E,c,{k:botMove(E,c,o.lv(c))},now);return true;}return false;}
    if(!o.solo&&(now>E.dl||o.gone(c))){act(E,c,{k:"stand"},now);return true;}
    return false;
  }
  if(E.phase==="dealer"){
    if(now<E.stepAt) return false;
    if(ins(E).some(function(x){return E.stat[x]==="stand";})&&total(E.dealer).t<17){E.dealer.push(E.deck.pop());E.stepAt=now+1000;ev(E,"dealerhit","딜러 "+total(E.dealer).t);return true;}
    settle(E,now);return true;
  }
  if(E.phase==="settle"&&now>E.dl){if(E.round>=C.rounds||!ins(E).length)end(E);else round(E,now);return true;}
  return false;
}
/* 방장이 바뀌어 덱을 모를 때: 치르던 라운드는 무르고(건 칩은 그대로) 다시 베팅부터 */
function rebuild(s,names,now){
  var E=create(s.order.map(function(id){return {id:id,name:names[id]||"?"};}),now);
  E.chips=s.chips;E.out=s.out;E.outN=s.outN||0;E.hist=s.hist||[];E.seq=s.seq;E.en=s.en;E.ev=[];E.tk=s.tk+1;
  if(s.phase==="settle"){E.round=s.round;if(E.round>=C.rounds||!ins(E).length){end(E);return E;}}else E.round=s.round-1;
  round(E,now);return E;
}
window.BJ={cfg:C,create:create,act:act,tick:tick,pub:pub,final:final,drop:drop,rebuild:rebuild,total:total,ins:ins,priv:function(){return null;}};
})();
