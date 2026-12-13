/* 원카드 규칙. 지금 라운지 원카드(onecard/app.*.js 의 cards and rules, the game itself)와 같은 규칙을 그대로 옮겼습니다.
   화면·연결과 상관없이 판(g) 하나만 다룹니다. 판은 JSON 으로 그대로 옮길 수 있습니다(업적 표시도 배열).
   카드 = 무늬+숫자 글자("S10","HA","DK"), 조커 "JB"(흑백) "JC"(컬러). 5명부터는 두 벌이고 두 번째 벌은 끝에 "*". */
(function(){
"use strict";
var SUITS=["S","H","D","C"],RANKS=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
var SUIT_CH={S:"♠",H:"♥",D:"♦",C:"♣"},SUIT_NAME={S:"스페이드",H:"하트",D:"다이아",C:"클로버"};
var DEAL={2:7,3:6,4:5,5:6,6:6,7:5,8:5},BUST=20,TAKE_MAX=20,CALL_PEN=2,CATCH_GRACE=700;
function cBase(c){return typeof c==="string"&&c.charAt(c.length-1)==="*"?c.slice(0,-1):c;}
function isJoker(c){var b=cBase(c);return b==="JB"||b==="JC";}
function cSuit(c){return isJoker(c)?null:c.charAt(0);}
function cRank(c){return isJoker(c)?"JK":cBase(c).slice(1);}
function validCard(c){if(typeof c!=="string"||c.length>5)return false;var b=cBase(c);return b==="JB"||b==="JC"||(SUITS.indexOf(b.charAt(0))>=0&&RANKS.indexOf(b.slice(1))>=0);}
/* 공격 카드가 다음 사람에게 먹이는 장수 */
function power(c){c=cBase(c);if(c==="JC")return 7;if(c==="JB")return 5;if(c==="SA")return 5;var r=cRank(c);return r==="A"?3:r==="2"?2:0;}
function isAttack(c){return power(c)>0;}
function cardName(c){c=cBase(c);if(c==="JC")return "컬러 조커";if(c==="JB")return "흑백 조커";return SUIT_CH[cSuit(c)]+cRank(c);}
var BAT={"3":1,"6":1,"7":2,"8":2,"10":1};
function josa(c,a,b){var k=isJoker(c)?0:BAT[cRank(c)]||0;return k?a:b;}
function eul(c){return cardName(c)+josa(c,"을","를");}
function ro(c){return cardName(c)+(isJoker(c)?"로":BAT[cRank(c)]===1?"으로":"로");}
function rnd(){try{var b=new Uint32Array(1);crypto.getRandomValues(b);return b[0]/4294967296;}catch(e){return Math.random();}}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function fullDeck(decks){var d=[],k,s,r;for(k=0;k<(decks||1);k++){var m=k?"*":"";for(s=0;s<4;s++)for(r=0;r<13;r++)d.push(SUITS[s]+RANKS[r]+m);d.push("JB"+m,"JC"+m);}return d;}
function decksFor(n){return n>=5?2:1;}
/* 공격을 받았을 때 받아칠 수 있나 */
function canCounter(top,c){
  if(isJoker(c)) return power(c)>=power(top);
  if(isJoker(top)||cBase(top)==="SA") return false;
  var tr=cRank(top),r=cRank(c);
  if(tr==="2") return r==="2"||(r==="A"&&cSuit(c)===cSuit(top));
  if(tr==="A") return r==="A";
  return false;
}
function isBlock(top,c){return !isJoker(top)&&cRank(top)==="2"&&cRank(c)==="3"&&cSuit(c)===cSuit(top);}
/* st={top,suit,atk} */
function canPlay(st,c){
  if(!st||!st.top) return false;
  if(st.atk>0) return canCounter(st.top,c)||isBlock(st.top,c);
  if(isJoker(c)||isJoker(st.top)) return true;
  var want=st.suit||cSuit(st.top);
  return cSuit(c)===want||cRank(c)===cRank(st.top);
}
function legalOf(st,hand){return hand.filter(function(c){return canPlay(st,c);});}
function whyNot(st,c){
  if(!st||!st.top||canPlay(st,c)) return "";
  var top=st.top;
  if(st.atk>0){
    if(cBase(top)==="JC") return "컬러 조커 공격은 컬러 조커로만 받아칠 수 있어요.";
    if(cBase(top)==="JB") return "흑백 조커 공격은 조커로만 받아칠 수 있어요.";
    if(cBase(top)==="SA") return "♠A 공격은 조커로만 받아칠 수 있어요.";
    if(cRank(top)==="2") return "2 공격은 다른 2, 같은 무늬 A, 조커로 받아치거나 같은 무늬 3으로 막을 수 있어요.";
    return "A 공격은 다른 A나 조커로만 받아칠 수 있어요.";
  }
  var want=st.suit||cSuit(top);
  if(st.suit&&st.suit!==cSuit(top)) return "7로 무늬가 "+SUIT_NAME[want]+"("+SUIT_CH[want]+")로 바뀌었어요. "+SUIT_NAME[want]+" 무늬나 숫자 "+cRank(top)+" 카드, 조커만 낼 수 있어요.";
  return "무늬("+SUIT_CH[want]+" "+SUIT_NAME[want]+")나 숫자("+cRank(top)+")가 같아야 낼 수 있어요. 조커는 언제나 낼 수 있어요.";
}
var SORT_S={S:0,H:1,D:2,C:3};
function sortHand(h){return h.slice().sort(function(a,b){var ja=isJoker(a),jb=isJoker(b);if(ja||jb)return (ja-jb)||(a<b?-1:a>b?1:0);return SORT_S[a.charAt(0)]-SORT_S[b.charAt(0)]||RANKS.indexOf(cRank(a))-RANKS.indexOf(cRank(b));});}
function sortHandBy(h,m,st){
  var a=sortHand(h);
  if(m==="rank") return a.sort(function(x,y){var jx=isJoker(x),jy=isJoker(y);if(jx||jy)return jx-jy;return RANKS.indexOf(cRank(x))-RANKS.indexOf(cRank(y))||SORT_S[x.charAt(0)]-SORT_S[y.charAt(0)];});
  if(m==="ok"&&st){var ok=legalOf(st,a);return ok.concat(a.filter(function(c){return ok.indexOf(c)<0;}));}
  return a;
}

/* ───── 판 ───── */
function newGame(players,now){
  var decks=decksFor(players.length),order=shuffle(players.map(function(p){return p.id;})),deck=shuffle(fullDeck(decks)),hands={},stats={},names={};
  var n=DEAL[order.length]||5;
  players.forEach(function(p){names[p.id]=p.name;});
  order.forEach(function(c){hands[c]=deck.splice(0,n);stats[c]={drew:0,maxHand:n,counters:0,sevens:0,kRun:0,tn:0,feats:[]};});
  var i=0;while(isJoker(deck[i]))i++;                    /* 처음 뒤집는 카드는 조커가 아님 */
  var top=deck.splice(i,1)[0];
  var g={decks:decks,deck:deck,disc:[top],hands:hands,order:order,names:names,turn:Math.floor(rnd()*order.length),dir:1,
    atk:0,chain:[],suit:null,called:{},out:{},outN:0,watch:null,pend:null,stats:stats,ev:[],en:0,seq:1,turnAt:now||0,over:false,winner:null,lastCard:null,lastWho:null,lastActor:null};
  evt(g,"start",null,{text:"카드를 나눠 줬어요."});
  setWatch(g,now);
  return g;
}
function active(g){return g.order.filter(function(c){return !g.out[c];});}
function cur(g){return g.order[g.turn];}
function top(g){return g.disc[g.disc.length-1];}
function st(g){return {top:top(g),suit:g.suit,atk:g.atk};}
function feat(g,c,f){var s=g.stats[c];if(s&&s.feats.indexOf(f)<0)s.feats.push(f);}
/* 일 하나: 화면이 차례로 보여 줍니다. 마지막 30개만 남김 */
function evt(g,k,who,o){
  var e={i:++g.en,k:k,who:who||null};for(var x in o)e[x]=o[x];
  g.ev.push(e);if(g.ev.length>30)g.ev.shift();return e;
}
function draw(g,cid,n){
  var h=g.hands[cid],got=0;
  for(var i=0;i<n;i++){
    if(!g.deck.length){var t=g.disc.pop();g.deck=shuffle(g.disc);g.disc=[t];if(g.deck.length)evt(g,"shuffle",null,{text:"남은 카드가 없어서 버린 카드를 다시 섞었어요."});}
    if(!g.deck.length) break;
    h.push(g.deck.pop());got++;
  }
  var s=g.stats[cid];s.drew+=got;s.maxHand=Math.max(s.maxHand,h.length);
  if(h.length!==1) g.called[cid]=false;
  return got;
}
function step(g,k,now){
  var n=g.order.length,i=g.turn,m=0,t;
  while(m<k){i=(i+g.dir+n)%n;if(!g.out[g.order[i]])m++;}
  if(g.out[g.order[i]]) for(t=0;t<n;t++){i=(i+g.dir+n)%n;if(!g.out[g.order[i]])break;}
  g.turn=i;g.turnAt=now||0;
}
/* 두 장 남은 사람이 낼 수 있으면, 라스트 카드를 외치기 전에 다른 사람이 잡을 수 있음 */
function setWatch(g,now){
  var c=cur(g),h=g.hands[c];
  g.watch=!g.over&&h&&h.length===2&&!g.called[c]&&legalOf(st(g),h).length?{cid:c,at:now||0}:null;
}
function bust(g,cid){
  g.out[cid]=++g.outN;
  var h=g.hands[cid];g.deck=shuffle(g.deck.concat(h));g.hands[cid]=[];
  evt(g,"bust",cid,{text:g.names[cid]+"님이 카드가 "+BUST+"장 이상이 돼서 파산했어요."});
}
function finish(g,winner,how){
  g.over=true;g.watch=null;g.pend=null;g.winner=winner;
  var s=g.stats[winner],last=g.lastCard;
  if(how==="out"){
    if(last&&isJoker(last)) feat(g,winner,"oc_joker_end");
    if(s.maxHand>=15) feat(g,winner,"oc_comeback");
    if(s.drew===0) feat(g,winner,"oc_clean");
    if(s.maxHand>=18) feat(g,winner,"oc_comeback18");
    if((s.tn||99)<=5) feat(g,winner,"oc_quick");
  }
  evt(g,"win",winner,{text:how==="out"?g.names[winner]+"님이 카드를 모두 냈어요!":g.names[winner]+"님만 남아서 이겼어요!"});
}
function afterDraw(g,cid){
  if(g.hands[cid].length>=BUST){bust(g,cid);var a=active(g);if(a.length===1){finish(g,a[0],"last");return true;}}
  return false;
}
/* 잡기: 먼저 누른 사람이 바로 이기지 않고, 잠깐(CATCH_GRACE) 기다렸다가 자기 화면에서 가장 빨리 누른 사람이 잡습니다 */
function catchDue(g,now){
  var P=g.pend;g.pend=null;if(!P||g.over) return false;
  var w=g.watch,t=P.t;
  if(!w||w.at!==P.at||w.cid!==t||g.called[t]||!g.hands[t]||g.hands[t].length!==2||g.out[P.cid]) return false;
  draw(g,t,CALL_PEN);g.watch=null;feat(g,P.cid,"oc_catch");
  evt(g,"catch",P.cid,{t:t,n:CALL_PEN,text:g.names[P.cid]+"님이 먼저 \"라스트 카드!\" "+g.names[t]+"님이 "+CALL_PEN+"장을 먹었어요."});
  if(afterDraw(g,t)) return true;
  if(cur(g)===t&&g.out[t]) step(g,1,now);
  setWatch(g,now);return true;
}
/* 한 사람의 동작 하나. a={k:"play",c,s} | {k:"draw"} | {k:"call",r} | {k:"catch",t,r}. 안 되면 까닭 글, 되면 "" */
function act(g,cid,a,now){
  if(!g||g.over) return "게임이 끝났어요.";
  var hand=g.hands[cid];if(!hand||g.out[cid]) return "참가하지 않은 사람이에요.";
  var s=g.stats[cid],me=g.names[cid],P,w,r;
  if(a.k==="catch"){
    w=g.watch;var t=a.t;
    if(!w||w.cid!==t||t===cid||g.called[t]||g.hands[t].length!==2) return "x";
    /* 일찍(0.5초 안에) 누른 잡기도 버리지 않고 받아 둠: 잡힐 사람이 외칠 틈(0.5초)이 지난 뒤에 판정. 예전에는 버튼이 보이는데도 조용히 무시됐음 */
    r=Math.max(600,typeof a.r==="number"?a.r:now-w.at);P=g.pend;
    if(P&&P.at===w.at){if(r<P.r){P.cid=cid;P.r=r;}return "";}
    g.pend={t:t,at:w.at,cid:cid,r:r,due:Math.max(now,w.at+500)+CATCH_GRACE};
    return "";
  }
  if(cur(g)!==cid) return "내 차례가 아니에요.";
  if(a.k==="call"){
    if(hand.length!==2||g.called[cid]) return "x";
    P=g.pend;w=g.watch;
    if(P&&w&&P.at===w.at&&P.t===cid){
      r=typeof a.r==="number"?a.r:now-w.at;
      if(r>P.r){catchDue(g,now);return "";}
    }
    g.pend=null;g.called[cid]=true;g.watch=null;evt(g,"call",cid,{text:me+": 라스트 카드!"});return "";
  }
  /* 나를 잡으려고 누른 사람이 기다리는 중에 내가 내거나 뽑으면, 잡기가 먼저 */
  if(g.pend&&g.pend.t===cid) catchDue(g,now);
  if(g.over) return "";
  if(g.lastActor!==cid){s.tn=(s.tn||0)+1;g.lastActor=cid;}
  if(a.k==="draw"){
    s.kRun=0;var ch=null,got;
    if(g.atk>0){
      var n=Math.min(g.atk,TAKE_MAX);got=draw(g,cid,n);ch=g.chain.filter(function(c,i,l){return c!==cid&&l.indexOf(c)===i;});
      if(got>=10) ch.forEach(function(c){feat(g,c,"oc_attack10");});
      if(got>=15) ch.forEach(function(c){feat(g,c,"oc_bomb15");});
      g.atk=0;g.chain=[];
      evt(g,"take",cid,{n:got,text:me+"님이 "+got+"장을 먹었어요."});
    }else{got=draw(g,cid,1);evt(g,"draw",cid,{n:got,text:me+"님이 한 장 뽑았어요."});}
    var fin=afterDraw(g,cid);
    if(ch&&g.out[cid]) ch.forEach(function(c){feat(g,c,"oc_finisher");});
    if(fin) return "";
    step(g,1,now);setWatch(g,now);return "";
  }
  if(a.k!=="play") return "알 수 없는 동작이에요.";
  var c=a.c,i=hand.indexOf(c);
  if(i<0) return "가지고 있지 않은 카드예요.";
  var tab=st(g);if(!canPlay(tab,c)) return "지금은 낼 수 없는 카드예요.";
  if(cRank(c)==="7"&&SUITS.indexOf(a.s)<0) return "바꿀 무늬를 골라 주세요.";
  var wasAtk=g.atk>0,hadTwo=hand.length===2,called=!!g.called[cid];
  hand.splice(i,1);g.disc.push(c);if(g.disc.length>40)g.disc.splice(0,g.disc.length-40);
  g.lastCard=c;g.lastWho=cid;g.watch=null;g.suit=null;
  var text=me+"님이 "+eul(c)+" 냈어요.",k=1,x=null;
  if(wasAtk&&isBlock(tab.top,c)){g.atk=0;g.chain=[];feat(g,cid,"oc_block");text=me+"님이 "+ro(c)+" 공격을 막았어요!";x="block";}
  else if(isAttack(c)){
    if(wasAtk){s.counters++;if(s.counters>=3)feat(g,cid,"oc_counter3");}
    g.atk+=power(c);g.chain.push(cid);x="atk";
    text=wasAtk?me+"님이 "+ro(c)+" 받아쳤어요! 다음 사람은 "+g.atk+"장":me+"님이 "+cardName(c)+" 공격! 다음 사람은 "+g.atk+"장";
  }else{
    var rk=cRank(c),na=active(g).length;
    if(rk==="7"){g.suit=a.s;s.sevens++;if(s.sevens>=5)feat(g,cid,"oc_seven5");text=me+"님이 7을 내고 무늬를 "+SUIT_CH[a.s]+" "+SUIT_NAME[a.s]+"로 바꿨어요.";x="seven";}
    else if(rk==="J"){k=2;text=me+"님이 J! 다음 사람을 건너뛰어요.";x="skip";}
    else if(rk==="Q"){g.dir=-g.dir;if(na===2)k=0;text=me+"님이 Q! 순서가 거꾸로 바뀌었어요.";x="rev";}
    else if(rk==="K"){k=0;text=me+"님이 K! 한 번 더 내요.";x="again";}
  }
  if(cRank(c)==="K"){s.kRun++;if(s.kRun>=3)feat(g,cid,"oc_king3");}else s.kRun=0;
  evt(g,"play",cid,{c:c,s:g.suit,atk:g.atk,x:x,text:text});
  if(!hand.length){finish(g,cid,"out");return "";}
  if(hadTwo&&hand.length===1&&!called){
    draw(g,cid,CALL_PEN);
    evt(g,"nocall",cid,{n:CALL_PEN,text:me+"님이 라스트 카드를 외치지 않아서 "+CALL_PEN+"장을 먹었어요."});
    if(afterDraw(g,cid)) return "";
  }
  step(g,k,now);setWatch(g,now);return "";
}
/* 방장이 사람을 내보냈을 때: 그 사람 카드는 덱으로, 꼴찌 */
function remove(g,cid,now){
  if(g.over||!g.hands[cid]||g.out[cid]) return false;
  var wasTurn=cur(g)===cid;bust(g,cid);g.ev[g.ev.length-1].text=g.names[cid]+"님이 나가서 게임에서 빠졌어요.";
  var a=active(g);if(a.length===1) finish(g,a[0],"last");
  else{if(wasTurn)step(g,1,now);setWatch(g,now);}
  return true;
}
/* 모두가 보는 판 (손패 없이 장수만) */
function pub(g){
  var counts={},called={},out={};
  g.order.forEach(function(c){counts[c]=g.hands[c].length;if(g.called[c]&&g.hands[c].length<=2)called[c]=true;if(g.out[c])out[c]=g.out[c];});
  return {seq:g.seq,decks:g.decks,order:g.order.slice(),turn:cur(g),dir:g.dir,disc:g.disc.slice(-12),dn:g.disc.length,suit:g.suit,atk:g.atk,chain:g.chain.slice(),
    counts:counts,called:called,out:out,outN:g.outN,deckN:g.deck.length,watch:g.watch,ev:g.ev.slice(-12),en:g.en,over:g.over,winner:g.winner,lastWho:g.lastWho,turnAt:g.turnAt};
}
function final(g){
  var rest=g.order.filter(function(c){return c!==g.winner;});
  var alive=rest.filter(function(c){return !g.out[c];}).sort(function(a,b){return g.hands[a].length-g.hands[b].length;});
  var bu=rest.filter(function(c){return g.out[c];}).sort(function(a,b){return g.out[b]-g.out[a];});
  return [g.winner].concat(alive,bu).map(function(c,i){return {id:c,name:g.names[c],rank:i+1,cards:g.hands[c].length,bust:!!g.out[c],feats:g.stats[c].feats.slice()};});
}
/* 방장이 바뀌었을 때 판을 다시 세우기: 모두가 아는 판(p) + 받은 손패(known). 모르는 카드는 남은 카드를 섞어 채웁니다 */
function rebuild(p,names,known,now){
  var all=fullDeck(p.decks),used={},hands={},stats={},pool;
  p.disc.forEach(function(c){used[c]=1;});
  for(var c in known) known[c].forEach(function(x){used[x]=1;});
  pool=shuffle(all.filter(function(x){return !used[x];}));
  /* 오래 전에 버린 카드(화면에 안 남은 것)는 덱에서 빼 두지 않으면 같은 카드가 두 장이 됨 → 버린 더미 장수만큼 덜어 냄 */
  var hidden=Math.max(0,(p.dn||p.disc.length)-p.disc.length),disc=pool.splice(0,Math.min(hidden,pool.length)).concat(p.disc);
  p.order.forEach(function(c){
    var n=p.counts[c]||0;
    hands[c]=known[c]&&known[c].length===n?known[c].slice():pool.splice(0,n);
    stats[c]={drew:0,maxHand:n,counters:0,sevens:0,kRun:0,tn:0,feats:[]};
  });
  var g={decks:p.decks,deck:pool,disc:disc,hands:hands,order:p.order.slice(),names:names,turn:Math.max(0,p.order.indexOf(p.turn)),dir:p.dir,
    atk:p.atk,chain:(p.chain||[]).slice(),suit:p.suit,called:{},out:{},outN:p.outN||0,watch:null,pend:null,stats:stats,ev:(p.ev||[]).slice(),en:p.en||0,seq:p.seq,turnAt:now,over:false,winner:null,lastCard:null,lastWho:p.lastWho,lastActor:null};
  for(c in p.called) g.called[c]=true;
  for(c in p.out){g.out[c]=p.out[c];g.hands[c]=[];}
  evt(g,"takeover",null,{text:"방장이 바뀌어서 하던 판을 이어가요."});
  setWatch(g,now);return g;
}

/* ───── 봇 ───── call: 라스트 카드를 외치기까지, catchAt: 사람을 잡기까지 */
var BOTLV={1:{think:[1300,1900],call:[2800,3600],forget:.3,catchAt:3600},2:{think:[900,1400],call:[2000,2600],forget:.08,catchAt:2300},3:{think:[650,1050],call:[1500,1900],forget:0,catchAt:1600}};
function bot(g,cid,lv){
  var h=g.hands[cid],s=st(g),legal=legalOf(s,h);
  if(!legal.length) return {k:"draw"};
  function suitPick(rest){var n={S:0,H:0,D:0,C:0};rest.forEach(function(c){if(!isJoker(c))n[cSuit(c)]++;});var b=SUITS[Math.floor(rnd()*4)];SUITS.forEach(function(x){if(n[x]>n[b])b=x;});return b;}
  function play(c){return {k:"play",c:c,s:cRank(c)==="7"?suitPick(h.filter(function(x){return x!==c;})):undefined};}
  if(lv===1){
    if(s.atk>0&&rnd()<.35) return {k:"draw"};
    return play(legal[Math.floor(rnd()*legal.length)]);
  }
  if(s.atk>0){
    var blk=legal.filter(function(c){return isBlock(s.top,c);})[0];if(blk) return play(blk);
    var cs=legal.filter(isAttack).sort(function(a,b){return power(a)-power(b);});
    if(lv===3&&s.atk<=2&&cs.length&&isJoker(cs[0])&&h.length<8) return {k:"draw"};
    return cs.length?play(cs[0]):{k:"draw"};
  }
  var act_=active(g),n=act_.length,i=act_.indexOf(cid),next=act_[(i+g.dir+n)%n],nextN=g.hands[next].length;
  var cnt={S:0,H:0,D:0,C:0};h.forEach(function(c){if(!isJoker(c))cnt[cSuit(c)]++;});
  var best=null,bs=-1e9;
  legal.forEach(function(c){
    var r=cRank(c),sc=0;
    if(!isJoker(c)) sc+=cnt[cSuit(c)]*1.2;
    if(isAttack(c)) sc+=nextN<=2?9:(lv===3?-4:-2)+(h.length<=3?4:0);
    if(isJoker(c)) sc-=3;
    if(r==="J") sc+=nextN<=2?7:1;
    if(r==="Q") sc+=nextN<=2?5:.5;
    if(r==="K"){var rest=h.filter(function(x){return x!==c;});sc+=legalOf({top:c,suit:null,atk:0},rest).length?4:-3;}
    if(r==="7") sc+=-1.5+(legal.length===1?3:0);
    sc+=rnd()*(lv===3?.6:1.6);
    if(sc>bs){bs=sc;best=c;}
  });
  return play(best);
}

window.OC={SUITS:SUITS,RANKS:RANKS,SUIT_CH:SUIT_CH,SUIT_NAME:SUIT_NAME,DEAL:DEAL,BUST:BUST,CALL_PEN:CALL_PEN,BOTLV:BOTLV,
  cBase:cBase,isJoker:isJoker,cSuit:cSuit,cRank:cRank,validCard:validCard,power:power,isAttack:isAttack,cardName:cardName,eul:eul,
  canPlay:canPlay,legalOf:legalOf,whyNot:whyNot,isBlock:isBlock,sortHandBy:sortHandBy,fullDeck:fullDeck,shuffle:shuffle,rnd:rnd,
  newGame:newGame,act:act,catchDue:catchDue,remove:remove,pub:pub,final:final,rebuild:rebuild,bot:bot,cur:cur,st:st,active:active};
})();
