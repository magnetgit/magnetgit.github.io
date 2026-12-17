/* 텍사스 홀덤 규칙(화면 없음). 예전 2D 홀덤의 규칙·숫자를 그대로 옮겼습니다.
   2~4명, 1,000칩씩. 10판(3판마다 블라인드 두 배), 칩을 다 잃으면 탈락, 끝났을 때 칩이 많은 순서로 순위. 올인은 사이드 팟으로 나눔.
   칩은 판마다 새로 받는 놀이용 숫자이고 현금 가치가 없습니다. */
(function(){
"use strict";
var C={hands:10,start:1000,turnMs:30000,showMs:7000,runMs:1300};
var SU=["S","H","D","C"],RK=["A","2","3","4","5","6","7","8","9","10","J","Q","K"],RV={J:11,Q:12,K:13,A:14};
var NAME=["하이 카드","원 페어","투 페어","트리플","스트레이트","플러시","풀 하우스","포카드","스트레이트 플러시"],ST={pre:"프리플랍",flop:"플랍",turn:"턴",river:"리버"};
function rnd(n){var a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a);}while(a[0]>=lim);return a[0]%n;}
function deck(){var d=[],i,j,t;SU.forEach(function(s){RK.forEach(function(r){d.push(s+r);});});for(i=d.length-1;i>0;i--){j=rnd(i+1);t=d[i];d[i]=d[j];d[j]=t;}return d;}
function rv(c){var r=c.slice(1);return RV[r]||+r;}
function uniq(a){return a.filter(function(x,i){return a.indexOf(x)===i;});}
function desc(a,b){return b-a;}
function straight(a){var u=uniq(a).sort(desc),i;if(u[0]===14)u.push(1);for(i=0;i+4<u.length;i++)if(u[i]-u[i+4]===4)return u[i];return 0;}
/* 최대 7장에서 가장 센 5장의 값: [족보, 비교할 숫자…] 왼쪽부터 큰 쪽이 이김 */
function evalHand(cs){
  var rs=cs.map(rv),cnt={},by={S:[],H:[],D:[],C:[]},s,sf;
  cs.forEach(function(c,i){cnt[rs[i]]=(cnt[rs[i]]||0)+1;by[c.charAt(0)].push(rs[i]);});
  for(s in by)if(by[s].length>=5){sf=straight(by[s]);if(sf)return [8,sf];}
  var g=Object.keys(cnt).map(Number).sort(function(a,b){return cnt[b]-cnt[a]||b-a;});
  function kick(ex,n){return uniq(rs).filter(function(r){return ex.indexOf(r)<0;}).sort(desc).slice(0,n);}
  if(cnt[g[0]]===4) return [7,g[0]].concat(kick([g[0]],1));
  if(cnt[g[0]]===3&&cnt[g[1]]>=2) return [6,g[0],g[1]];
  for(s in by)if(by[s].length>=5)return [5].concat(by[s].sort(desc).slice(0,5));
  sf=straight(rs);if(sf) return [4,sf];
  if(cnt[g[0]]===3) return [3,g[0]].concat(kick([g[0]],2));
  if(cnt[g[0]]===2&&cnt[g[1]]===2) return [2,g[0],g[1]].concat(kick([g[0],g[1]],1));
  if(cnt[g[0]]===2) return [1,g[0]].concat(kick([g[0]],3));
  return [0].concat(kick([],5));
}
function cmp(a,b){for(var i=0;i<Math.max(a.length,b.length);i++){var d=(a[i]||0)-(b[i]||0);if(d)return d;}return 0;}
function handName(v){return v[0]===8&&v[1]===14?"로열 플러시":NAME[v[0]];}
/* 족보를 이루는 다섯 장(화면에서 들어 올려 보여 줌) */
function best5(cs){
  if(cs.length<=5) return cs.slice();
  var best=null,bv=null,n=cs.length,a,b,s,v;
  if(n===6){for(a=0;a<6;a++){s=cs.filter(function(x,i){return i!==a;});v=evalHand(s);if(!bv||cmp(v,bv)>0){bv=v;best=s;}}return best;}
  for(a=0;a<n;a++)for(b=a+1;b<n;b++){s=cs.filter(function(x,i){return i!==a&&i!==b;});v=evalHand(s);if(!bv||cmp(v,bv)>0){bv=v;best=s;}}
  return best;
}
function ev(E,k,text,who,x){E.en++;var e={i:E.en,k:k,text:text,who:who||null};for(var p in x)e[p]=x[p];E.ev.push(e);if(E.ev.length>8)E.ev.shift();}
function feat(E,c,id){var a=E.feats[c]||(E.feats[c]=[]);if(a.indexOf(id)<0)a.push(id);}
function alive(E){return E.order.filter(function(c){return !E.out[c];});}
function inn(E){return alive(E).filter(function(c){return !E.folded[c];});}
function can(E){return inn(E).filter(function(c){return !E.allin[c];});}
function pot(E){var t=0;for(var c in E.put)t+=E.put[c];return t;}
function pay(E,c,n){n=Math.max(0,Math.min(n,E.chips[c]));E.chips[c]-=n;E.bet[c]=(E.bet[c]||0)+n;E.put[c]=(E.put[c]||0)+n;if(E.chips[c]===0)E.allin[c]=true;return n;}
function nextFrom(E,c,list){var o=E.order,i=o.indexOf(c),k,x;for(k=1;k<=o.length;k++){x=o[(i+k)%o.length];if(list.indexOf(x)>=0)return x;}return null;}
function base(players){
  var E={seq:0,en:0,ev:[],tk:0,hn:0,feats:{},fs:{},order:[],names:{},chips:{},out:{},outN:0,hands:{},board:[],street:"",phase:"",put:{},bet:{},cur:0,minRaise:20,turn:null,acted:{},folded:{},allin:{},dealer:null,sbp:null,bbp:null,sb:10,bb:20,dl:0,lim:0,show:{},win:[],hist:[],last:{},over:false,botAt:{},stepAt:0};
  players.forEach(function(p){E.order.push(p.id);E.names[p.id]=p.name;E.chips[p.id]=C.start;});return E;
}
function create(players,now){var E=base(players);hand(E,now);return E;}
function hand(E,now){
  var al=alive(E),f;
  if(al.length<2||E.hn>=C.hands){
    E.over=true;E.phase="over";E.turn=null;E.lim=0;f=final(E)[0];
    if(E.fs[f.id]&&E.fs[f.id].min<=200){feat(E,f.id,"th_comeback");}
    ev(E,"win",f.name+"님이 칩 "+f.chips+"개로 1등!",f.id);return;
  }
  E.hn++;E.sb=10*Math.pow(2,Math.floor((E.hn-1)/3));E.bb=E.sb*2;
  E.dealer=E.dealer?nextFrom(E,E.dealer,al)||al[0]:al[rnd(al.length)];
  E.deck=deck();E.hands={};E.board=[];E.put={};E.bet={};E.folded={};E.allin={};E.acted={};E.show={};E.win=[];E.last={};E.turn=null;
  E.c0=JSON.parse(JSON.stringify(E.chips));
  al.forEach(function(c){E.hands[c]=[E.deck.pop(),E.deck.pop()];});
  E.sbp=al.length===2?E.dealer:nextFrom(E,E.dealer,al);E.bbp=nextFrom(E,E.sbp,al);
  pay(E,E.sbp,E.sb);pay(E,E.bbp,E.bb);
  E.street="pre";E.phase="bet";E.cur=E.bb;E.minRaise=E.bb;
  ev(E,"deal",E.hn+"번째 판 · 블라인드 "+E.sb+"/"+E.bb);
  f=nextFrom(E,E.bbp,can(E));
  if(!f||lone(E))runOut(E,now);else{turn(E,f,now);E.dl+=1500;}
}
/* 더 걸 사람이 없나(한 명만 남았고 이미 맞췄거나, 모두 올인) */
function lone(E){var l=can(E);if(l.length>1)return false;if(!l.length)return true;var me=l[0],m=0;inn(E).forEach(function(x){if(x!==me)m=Math.max(m,E.bet[x]||0);});return (E.bet[me]||0)>=m;}
function turn(E,c,now){E.turn=c;E.dl=now+C.turnMs;E.lim=C.turnMs;E.tk++;E.botAt={};}
function after(E,c,now){
  if(inn(E).length===1){award(E,now);return;}
  if(lone(E)){street(E,now);return;}
  var wait=can(E).filter(function(x){return !(E.acted[x]&&(E.bet[x]||0)===E.cur);}),n=wait.length?nextFrom(E,c,wait):null;
  if(n)turn(E,n,now);else street(E,now);
}
function openBoard(E){
  if(!E.board.length){E.board=[E.deck.pop(),E.deck.pop(),E.deck.pop()];E.street="flop";}
  else{E.board.push(E.deck.pop());E.street=E.board.length===4?"turn":"river";}
  ev(E,"board",ST[E.street]);
}
function street(E,now){
  E.turn=null;
  if(E.street==="river"){showdown(E,now);return;}
  /* 모두 올인이면 카드를 먼저 공개하고 남은 바닥 카드를 한 번씩 천천히 엶 */
  if(can(E).length<2){runOut(E,now);return;}
  E.bet={};E.cur=0;E.minRaise=E.bb;E.acted={};E.last={};
  openBoard(E);turn(E,nextFrom(E,E.dealer,can(E)),now);E.dl+=1200;
}
function runOut(E,now){E.turn=null;E.phase="run";E.lim=0;E.tk++;E.stepAt=now+C.runMs;if(inn(E).length>1)inn(E).forEach(function(c){E.show[c]=E.hands[c].slice();});ev(E,"run","모두 올인! 남은 카드를 열어요");}
function award(E,now){
  var w=inn(E)[0],p=pot(E),f=E.fs[w]||(E.fs[w]={fw:0,min:C.start});
  E.chips[w]+=p;E.win=[{id:w,amt:p,name:""}];f.fw++;if(f.fw>=3)feat(E,w,"th_bluff");if(p>=1500)feat(E,w,"th_bigpot");
  ev(E,"take",E.names[w]+"님이 "+p+"칩을 가져가요",w);endHand(E,now);
}
function showdown(E,now){
  var l=inn(E),v={},ps,ex,won={},top=0,prev=0,lv;
  l.forEach(function(c){v[c]=evalHand(E.hands[c].concat(E.board));E.show[c]=E.hands[c].slice();});
  /* 아무도 못 따라온 만큼은 돌려줌 */
  ps=Object.keys(E.put).sort(function(a,b){return E.put[b]-E.put[a];});
  if(ps.length>1&&l.indexOf(ps[0])>=0){ex=E.put[ps[0]]-E.put[ps[1]];if(ex>0){E.put[ps[0]]-=ex;E.chips[ps[0]]+=ex;}}
  /* 낸 칩이 다른 층마다 팟 하나 */
  lv=uniq(Object.keys(E.put).map(function(c){return E.put[c];}).filter(function(x){return x>0;})).sort(function(a,b){return a-b;});
  l.forEach(function(c){top=Math.max(top,E.put[c]||0);});
  lv.forEach(function(L){
    var size=0,el,best=null,ws=[];for(var c in E.put)size+=Math.max(0,Math.min(E.put[c],L)-prev);
    el=l.filter(function(c){return (E.put[c]||0)>=L;});prev=L;if(!size)return;
    if(!el.length)el=l.filter(function(c){return (E.put[c]||0)===top;});
    if(!el.length)return;
    el.forEach(function(c){var d=best?cmp(v[c],best):1;if(d>0){best=v[c];ws=[c];}else if(d===0)ws.push(c);});
    var sh=Math.floor(size/ws.length);ws.forEach(function(c){won[c]=(won[c]||0)+sh;});won[ws[0]]+=size-sh*ws.length;
  });
  E.win=Object.keys(won).map(function(c){return {id:c,amt:won[c],name:handName(v[c]),r:v[c][0]};}).sort(function(a,b){return b.amt-a.amt;});
  Object.keys(won).forEach(function(c){
    E.chips[c]+=won[c];if(won[c]-(E.put[c]||0)<=0)return;
    if(E.allin[c])feat(E,c,"th_allin_win");if(v[c][0]>=6)feat(E,c,"th_fullhouse");if(v[c][0]>=7)feat(E,c,"th_quads");if(v[c][0]===8)feat(E,c,"th_sflush");if(won[c]>=1500)feat(E,c,"th_bigpot");
  });
  var t=E.win[0];if(t)ev(E,"show",E.names[t.id]+"님 "+t.name+"! "+t.amt+"칩",t.id);endHand(E,now);
}
function endHand(E,now){
  var h={},ko=false;E.turn=null;E.phase="show";E.lim=0;E.tk++;E.dl=now+(Object.keys(E.show).length?C.showMs:3500);
  E.order.forEach(function(c){h[c]=E.c0&&E.c0[c]>0?E.chips[c]-E.c0[c]:null;});E.hist.push(h);
  alive(E).forEach(function(c){if(E.chips[c]<=0){E.chips[c]=0;E.out[c]=++E.outN;ko=true;}});
  if(ko&&E.win[0])feat(E,E.win[0].id,"th_knock");
  alive(E).forEach(function(c){var f=E.fs[c]||(E.fs[c]={fw:0,min:C.start});f.min=Math.min(f.min,E.chips[c]);});
}
function final(E){
  var l=E.order.map(function(c){return {id:c,name:E.names[c],chips:Math.max(0,E.chips[c]|0),out:E.out[c]||0,feats:(E.feats[c]||[]).slice(0,12)};});
  l.sort(function(a,b){return (a.out?1:0)-(b.out?1:0)||b.chips-a.chips||b.out-a.out;});
  l.forEach(function(x,i){var p=l[i-1];x.rank=i&&!x.out&&!p.out&&p.chips===x.chips?p.rank:i+1;});return l;
}
/* 모두가 보는 판. 공개하지 않은 손패는 들어가지 않음(hold = 카드를 들고 있는 사람) */
function pub(E){
  var hold={},end=E.phase==="show"||E.phase==="over";for(var c in E.hands)hold[c]=1;
  return JSON.parse(JSON.stringify({order:E.order,seq:E.seq,en:E.en,ev:E.ev,tk:E.tk,lim:E.lim,hn:E.hn,hands:C.hands,phase:E.phase,street:E.street,turn:E.turn,chips:E.chips,bet:E.bet,put:E.put,pot:end?0:pot(E),cur:E.cur,minRaise:E.minRaise,
    board:E.board,folded:E.folded,allin:E.allin,dealer:E.dealer,sbp:E.sbp,bbp:E.bbp,sb:E.sb,bb:E.bb,hold:hold,show:E.show,win:E.win,last:E.last,out:E.out,outN:E.outN,hist:E.hist,over:E.over}));
}
function act(E,id,a,now){
  if(E.over) return "게임이 끝났어요.";
  if(E.phase!=="bet"||E.turn!==id) return "x";
  var mine=E.bet[id]||0,need=E.cur-mine,nm=E.names[id],max=mine+E.chips[id],p,to,up;
  if(a.k==="fold"){E.folded[id]=true;E.last[id]="폴드";ev(E,"fold",nm+"님 폴드",id);}
  else if(a.k==="check"){if(need>0)return "체크할 수 없어요. 콜하거나 폴드해 주세요.";E.last[id]="체크";ev(E,"check",nm+"님 체크",id);}
  else if(a.k==="call"){if(need<=0)return act(E,id,{k:"check"},now);p=pay(E,id,need);E.last[id]=E.allin[id]?"올인":"콜 "+p;ev(E,E.allin[id]?"allin":"call",E.allin[id]?nm+"님 올인! ("+p+")":nm+"님 콜 "+p,id);}
  else if(a.k==="raise"||a.k==="allin"){
    to=a.k==="allin"?max:Math.floor(+a.v);if(!(to>=1&&to<=1e7))return "x";
    to=Math.min(to,max);
    if(to<=E.cur){if(to<max)return "그 금액으로는 올릴 수 없어요.";return act(E,id,{k:"call"},now);}
    if(to<E.cur+E.minRaise&&to<max)return "최소 "+(E.cur+E.minRaise)+"칩까지 올려야 해요.";
    up=to-E.cur;var open=E.cur===0;pay(E,id,to-mine);if(up>=E.minRaise){E.minRaise=up;E.acted={};}
    E.cur=to;E.last[id]=E.allin[id]?"올인":(open?"베팅 ":"레이즈 ")+to;ev(E,E.allin[id]?"allin":"raise",E.allin[id]?nm+"님 올인! ("+to+")":nm+"님 "+(open?"베팅 ":"레이즈 ")+to,id);
  }else return "x";
  E.acted[id]=true;after(E,id,now);return "";
}
function drop(E,id,now){
  if(E.over||E.order.indexOf(id)<0||E.out[id]) return false;
  E.folded[id]=true;E.out[id]=++E.outN;E.chips[id]=0;
  if(E.phase==="bet"){if(E.turn===id){E.acted[id]=true;after(E,id,now);}else if(inn(E).length===1)award(E,now);else if(lone(E))street(E,now);}
  else if(E.phase==="run"&&inn(E).length===1)award(E,now);
  return true;
}
/* ── 봇(자기 손패와 바닥만 봄) ── */
function strength(E,c){
  var h=E.hands[c],b=E.board,r1=rv(h[0]),r2=rv(h[1]),hi=Math.max(r1,r2),lo=Math.min(r1,r2),su=h[0].charAt(0)===h[1].charAt(0),s,i;
  if(!b.length){s=r1===r2?.5+hi/28:(hi+lo)/40+(su?.06:0)+(hi-lo<=2?.04:0)+(hi===14?.06:0);return Math.min(1,s);}
  var all=h.concat(b),v=evalHand(all),bv=b.length>=5?evalHand(b):[-1],top=Math.max.apply(null,b.map(rv));
  s=[.18,.42,.72,.84,.9,.93,.97,.99,1][v[0]];
  if(v[0]===1){s=v[1]===hi||v[1]===lo?(v[1]>=top?.6:.45):.25;if(r1===r2&&r1>top)s=.68;}
  if(bv[0]===v[0]&&v[0]>=1&&cmp(v,bv)===0)s=.2;
  if(b.length<5){var m={},u=uniq(all.map(rv)).sort(function(x,y){return x-y;});all.forEach(function(x){m[x.charAt(0)]=(m[x.charAt(0)]||0)+1;});
    for(i in m)if(m[i]===4){s+=.12;break;}
    for(i=0;i+3<u.length;i++)if(u[i+3]-u[i]===3){s+=.08;break;}}
  return Math.min(1,s);
}
function bot(E,c,lv){
  var need=E.cur-(E.bet[c]||0),P=pot(E),st=strength(E,c)+(Math.random()-.5)*(lv===1?.35:lv===2?.16:.06),odds=need>0?need/(P+need):0,max=(E.bet[c]||0)+E.chips[c],tight=lv===3?.06:lv===2?0:-.08;
  function up(f){var t=E.cur+Math.max(E.minRaise,Math.round(P*f/10)*10);return t>=max?{k:"allin"}:{k:"raise",v:t};}
  if(need<=0){
    if(st>.78-tight/2) return up(.7);
    if(st>.55&&Math.random()<(lv===1?.25:.5)) return up(.5);
    if(lv===3&&inn(E).length<=2&&Math.random()<.1) return up(.5);
    return {k:"check"};
  }
  if(st>.86) return Math.random()<.7?up(1):{k:"call"};
  if(st>.7&&need<E.chips[c]*.5) return Math.random()<(lv===3?.4:.2)?up(.6):{k:"call"};
  if(st>odds+.18+tight||(lv===1&&Math.random()<.45&&need<=E.bb*3)) return need>=E.chips[c]&&st<.62?{k:"fold"}:{k:"call"};
  return {k:"fold"};
}
function pass(E,c){return E.cur-(E.bet[c]||0)>0?{k:"fold"}:{k:"check"};}
function tick(E,now,o){
  var c;
  if(E.over) return false;
  if(E.phase==="bet"){
    c=E.turn;if(!c) return false;
    if(o.lv(c)){
      if(!E.botAt[c]){var lk=E.ev[E.ev.length-1].k;E.botAt[c]=now+1100+Math.random()*1300+(lk==="deal"?1300:lk==="board"?900:0);}
      else if(now>=E.botAt[c]){E.botAt={};if(act(E,c,bot(E,c,o.lv(c)),now))act(E,c,pass(E,c),now);return true;}
      return false;
    }
    if(!o.solo&&(now>E.dl||o.gone(c))){act(E,c,pass(E,c),now);return true;}
    return false;
  }
  if(E.phase==="run"){
    if(now<E.stepAt) return false;
    if(E.board.length<5){E.bet={};openBoard(E);E.stepAt=now+C.runMs+(E.board.length===3?500:0);return true;}
    showdown(E,now);return true;
  }
  if(E.phase==="show"&&now>E.dl){hand(E,now);return true;}
  return false;
}
/* 방장이 바뀌어 손패와 덱을 모를 때: 치르던 판은 무르고(낸 칩을 돌려주고) 새로 나눠 줌 */
function rebuild(s,names,now){
  var E=base(s.order.map(function(id){return {id:id,name:names[id]||"?"};})),mid=s.phase==="bet"||s.phase==="run";
  E.chips=s.chips;E.out=s.out;E.outN=s.outN||0;E.hist=s.hist||[];E.seq=s.seq;E.en=s.en;E.tk=s.tk+1;E.dealer=s.dealer;E.hn=mid?s.hn-1:s.hn;
  if(mid)for(var c in s.put)if(!E.out[c])E.chips[c]+=s.put[c];
  hand(E,now);return E;
}
window.TH={cfg:C,ST:ST,NAME:NAME,create:create,act:act,tick:tick,pub:pub,final:final,drop:drop,rebuild:rebuild,eval:evalHand,cmp:cmp,handName:handName,best5:best5,rv:rv,alive:alive,pot:pot,
  priv:function(E){var h={};E.order.forEach(function(c){h[c]=E.out[c]&&!E.show[c]?[]:E.hands[c]||[];});return h;}};
})();
