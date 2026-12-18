/* 블랙잭 3D: 탁자 위 배치와 단추. 방·기록·상점은 ../tablekit/tgame.js, 규칙은 engine.js */
(function(){
"use strict";
var B=window.BJ,C=B.cfg,A=null,bet=0,last=0,dblAt=0,allAt=0,seenRound="";
/* 자리(나부터 시계 방향). 가로 화면은 왼쪽·왼쪽 위·오른쪽, 세로 화면은 딜러 아래에 한 줄 */
function spots(n,P){
  var me=P?{x:.35,z:4.35,s:1.5,bx:.35,bz:2,kx:-2.45,kz:3.75,cs:1.05,bs:1.15}:{x:0,z:2.6,s:1.25,bx:0,bz:.75,kx:-3.1,kz:3,cs:1,bs:1},o=[];
  if(P){var xs={1:[0],2:[-1.75,1.75],3:[-2.75,0,2.75]}[n-1]||[];o=xs.map(function(x){return {x:x,z:-1.35,s:.95,bx:x+.65,bz:.1,kx:x-.68,kz:.1,cs:.58,bs:.7};});}
  else{var L={x:-5.35,z:.75,s:.95,bx:-3.75,bz:.35,kx:-5.4,kz:2.15,cs:.8,bs:.85},U={x:-4.6,z:-2.1,s:.85,bx:-2.95,bz:-1.5,kx:-6.2,kz:-1.35,cs:.7,bs:.8},R={x:5.35,z:.75,s:.95,bx:3.75,bz:.35,kx:5.4,kz:2.15,cs:.8,bs:.85};
    o={1:[L],2:[L,R],3:[L,U,R]}[n-1]||[];}
  return [me].concat(o);
}
function dealer(P){return P?{x:0,z:-4.5,s:1.15,deck:{x:2.7,z:-4.5,s:.75},muck:{x:-2.6,z:-4.5}}:{x:0,z:-2.35,s:1,deck:{x:4.35,z:-2.35,s:.8},muck:{x:-2.6,z:-3.4}};}
function fan(n,s,mine){return Math.min(mine?.66:.46,(mine?3.1:1.7)/Math.max(1,n-1))*s;}
function bets(c){var s=c.s,id=c.me;return s.phase==="bet"&&c.inGame&&!s.out[id]&&!s.bets[id];}
function maxBet(c){return Math.min(c.s.chips[c.me],C.max);}

function scene(c){
  var s=c.s,P=c.P,D=dealer(P),S=spots(c.list.length,P),cards=[],chips=[],rings=[],glow=null,R="r"+s.round+":",seats={},gap=120;
  var set=s.phase==="settle"||s.phase==="over"&&Object.keys(s.res).length;
  function put(cs,key,x,z,st,mine,look,dim){
    var d=fan(cs.length,st,mine);cs.forEach(function(k,i){cards.push({k:R+key+i,c:k==="??"?null:k,x:x+(i-(cs.length-1)/2)*d,z:z,y:i*.012,s:st,rot:mine?0:(i%2?.02:-.02),face:look&&look.face||null,back:look&&look.back||null,dim:dim,wait:260,gap:gap});});
  }
  c.list.forEach(function(id,i){
    var q=S[i],h=s.hands[id]||[],b=s.bets[id]||0,r=set?s.res[id]:null,bank=s.chips[id]-(s.out[id]?0:set?(r&&r.d>=0?b+r.d:0):b),mine=i===0&&c.inGame;seats[id]=q;
    if(s.out[id]&&!h.length&&!set){rings.push({x:q.bx,z:q.bz,r:.5*q.bs});return;}
    if(mine&&bets(c)&&bet)  {b=bet;bank-=bet;}
    put(h,id+":",q.x,q.z,q.s,mine,c.look(id),s.stat[id]==="bust");
    rings.push({x:q.bx,z:q.bz,r:.72*q.bs,on:s.turn===id||s.phase==="bet"&&!b&&!s.out[id]});
    if(r) b=r.d>0?b+r.d:r.d<0?0:b;
    if(b>0)chips.push({k:"bet:"+id,amt:b,x:q.bx,z:q.bz,s:q.bs,src:set?{x:D.x,z:D.z}:{x:q.kx,z:q.kz}});
    if(bank>0)chips.push({k:"bank:"+id,amt:bank,x:q.kx,z:q.kz,s:q.cs});
    if(s.turn===id)glow={x:q.x,z:q.z,w:4.6*q.s,h:3.4*q.s};
  });
  put(s.dealer,"d",D.x,D.z,D.s,false,c.look(c.me));
  if(s.phase==="dealer")glow={x:D.x,z:D.z,w:4.6,h:3.2};
  if(s.phase==="bet"&&bets(c))glow={x:S[0].bx,z:S[0].bz,w:3,h:3};
  return {cards:cards,chips:chips,rings:rings,glow:glow,deck:D.deck,muck:D.muck,back:c.look(c.me).back||null,
    sink:function(k){var p=k.split(":"),id=p.slice(1).join(":"),q=seats[id];return p[0]!=="bet"||!q?null:set?{x:D.x,z:D.z}:{x:q.kx,z:q.kz};}};
}
function tags(c){
  var s=c.s,P=c.P,D=dealer(P),S=spots(c.list.length,P),o=[],set=s.phase==="settle"||s.phase==="over",n=s.dealer.length;
  if(n){var t=B.total(s.dealer),hid=s.dealer.indexOf("??")>=0;o.push({x:D.x,z:D.z-.72*D.s,html:'<span>딜러 <em>'+(hid?t.t+"+?":t.t>21?t.t+" 버스트":t.t===21&&n===2?"블랙잭":t.t)+'</em></span>',cls:s.phase==="dealer"?"on":""});}
  c.list.forEach(function(id,i){
    var q=S[i],h=s.hands[id]||[],r=set?s.res[id]:null,out=s.out[id]&&!r,mine=i===0&&c.inGame,b=s.bets[id]||0,v=h.length?B.total(h):null,x="",tot="";
    if(v)tot=s.stat[id]==="bj"?"블랙잭":s.stat[id]==="bust"?v.t+" 버스트":(v.soft&&v.t<21&&s.stat[id]==="play"?(v.t-10)+"/"+v.t:""+v.t);
    if(out)x='<span>탈락</span>';
    else x='<span>'+(P&&!mine?'':'칩 ')+(s.chips[id]-(r?0:mine&&bets(c)?bet:b)).toLocaleString()+(mine||!v?"":' · <em>'+(P&&s.stat[id]==="bust"?"버스트":tot)+'</em>')+(!v&&s.phase==="bet"?(b?' · 베팅 '+b:mine?"":' · 고르는 중'):"")+'</span>';
    if(r)x+='<u class="'+(r.d>0?"up":r.d<0?"dn":"")+'">'+(r.d>0?"+"+r.d:r.d<0?r.d:"±0")+" "+r.why+'</u>';
    o.push({id:id,x:mine?(P?q.kx*.93:3.3):q.x,z:mine?(P?q.kz-.8:3):q.z-.74*q.s,html:x,cls:(s.turn===id?"on ":"")+(out?"out ":"")+(mine?"mine":P?"sm":"")});
    if(mine&&v)o.push({x:q.x,z:q.z-.74*q.s,html:tot,cls:"tot"+(s.stat[id]==="bust"?" bad":v.t===21?" good":"")});
  });
  return o;
}
function controls(c){
  var s=c.s,$=A.$,my=bets(c),turn=c.live&&s.turn===c.me,h=s.hands[c.me]||[],mx=my?maxBet(c):0,t="";
  if(seenRound!==c.G.gid+":"+s.round){seenRound=c.G.gid+":"+s.round;bet=0;allAt=0;dblAt=0;}
  if(bet>mx)bet=mx;
  $("fBet").hidden=!my;$("fAct").hidden=my;
  if(my){
    Array.prototype.forEach.call($("bChips").children,function(b){b.disabled=!c.live||bet+ +b.dataset.v>mx&&bet>=mx;});
    $("bClr").disabled=!bet;$("bSame").disabled=!last||!c.live;$("bSame").textContent=last?"지난번 "+Math.min(last,mx):"지난번";
    var all=bet===s.chips[c.me]&&bet>0;
    $("bBet").disabled=!c.live||!bet;$("bBet").textContent=!bet?"베팅":all&&!(Date.now()-allAt<4000)?"전부 걸기 "+bet:all?"한 번 더 누르면 전부":"베팅 "+bet;
    t="칩을 눌러 베팅하세요 (최대 "+mx+")";
  }else{
    $("bHit").disabled=$("bStand").disabled=!turn;
    var can=turn&&h.length===2&&s.chips[c.me]>=s.bets[c.me]*2;$("bDbl").disabled=!can;
    if(s.phase==="over")t="게임 끝";
    else if(turn)t="내 차례 · 합 "+B.total(h).t;
    else if(s.turn)t=c.nm(s.turn)+"님 차례";
    else if(s.phase==="bet")t=s.out[c.me]?"칩을 다 써서 구경 중이에요":!c.inGame?"베팅을 기다리는 중":"다른 사람의 베팅을 기다리는 중";
    else if(s.phase==="dealer")t="딜러 차례";
    else if(s.phase==="settle"){var r=s.res[c.me];t=r?(r.d>0?"+"+r.d+"칩! ":r.d<0?r.d+"칩. ":"")+r.why:"정산 중";}
  }
  $("fTurn").textContent=t;$("fTurn").classList.toggle("my",!!(turn||my));
}
function event(e,c,o){
  var s=c.s;
  if(e.k==="bust")o.sfx(e.who===c.me?"bust":"miss0");
  else if(e.k==="double")o.sfx("chips");
  else if(e.k==="stand")o.sfx("knock");
  else if(e.k==="round"){o.toast(s.round+" / "+s.rounds+" 라운드","",1300);}
  else if(e.k==="settle"){var r=s.res[c.me];if(r){o.toast((r.d>0?"+"+r.d+" ":r.d<0?r.d+" ":"")+r.why,r.d>0?"good":r.d<0?"bad":"",2200);o.sfx(r.d>0?(r.why==="블랙잭!"?"fin":"win"):r.d<0?"lose":"knock");}}
  if(s.turn===c.me&&e===s.ev[s.ev.length-1])o.sfx("turn");
}
function arcText(x,t,r,cy,font,col){   /* 위로 볼록한 호를 따라 글자를 놓음(단위 .01) */
  x.font=font;x.fillStyle=col;x.textAlign="center";x.textBaseline="middle";var w=x.measureText(t).width,a=-w/r/2,i;
  for(i=0;i<t.length;i++){var k=x.measureText(t[i]).width;a+=k/r/2;x.save();x.translate(Math.sin(a)*r,cy-Math.cos(a)*r);x.rotate(a);x.fillText(t[i],0,0);x.restore();a+=k/r/2;}
}
window.TGAME({
  engine:B,game:"blackjack",name:"블랙잭",key:"bj3",min:1,unit:"라운드",
  desc:"1,000칩으로 시작해 6라운드 뒤 칩이 많은 사람이 이깁니다. 베팅 10~500, 블랙잭은 1.5배. 칩은 판마다 새로 받는 놀이용이라 현금 가치가 없습니다.",
  soloText:"딜러와 겨루며 6라운드 뒤 칩이 많은 순서로 순위를 매깁니다. 시간 제한은 없습니다.",
  mode:function(s){return Math.min(s.round,s.rounds)+"/"+s.rounds+" 라운드";},
  table:{shape:"half",shoe:true,size:{l:[8,4.5],p:[4.3,6.8]},bg:"#0d1512",felt:["#1c7a55","#0d4632"],rim:"#4a2a18",pad:"#2c1b12",floor:["#20302a","#2d4037"],
    print:function(x,G){
      x.save();x.scale(.01,.01);var P=G.P,r=980,cy=880;x.globalAlpha=.75;
      if(P){arcText(x,"블랙잭은 1.5배 · 딜러는 17 이상에서 멈춤",2600,2692,"700 27px 'Malgun Gothic',system-ui,sans-serif","#f0d68c");x.restore();return;}
      arcText(x,"블랙잭은 1.5배",r,cy,"800 46px 'Malgun Gothic',system-ui,sans-serif","#f0d68c");
      arcText(x,"딜러는 17 이상에서 멈춥니다",r-62,cy,"600 28px 'Malgun Gothic',system-ui,sans-serif","#d8ecdf");
      x.strokeStyle="#f0d68c";x.globalAlpha=.35;x.lineWidth=3;x.beginPath();x.arc(0,cy,r+44,-Math.PI/2-.5,-Math.PI/2+.5);x.stroke();x.restore();
    }},
  scene:scene,tags:tags,controls:controls,event:event,reset:function(){bet=0;seenRound="";},
  demo:function(back,face,big,G){
    var P=G.P,l=["SA","HK","D9","C5"],cs=l.map(function(k,i){return {k:"demo"+i,c:k,x:(i-1.5)*(P?1.25:1.5)+(P?0:.2),z:P?(big?-.6:-1.2):-.3,s:P?1.25:1.4,y:i*.012,rot:(1.5-i)*.07,face:face,back:back};});
    cs.push({k:"demob",c:null,x:P?-1.1:-4.6,z:P?1.6:-.1,s:P?1.25:1.4,rot:.12,back:back});
    return {cards:cs,chips:[{k:"d1",amt:888,x:P?1.3:4.6,z:P?1.5:.2,s:1.1}],deck:dealer(P).deck,back:back,rings:[]};
  },
  init:function(a){
    A=a;var $=a.$;
    a.on("bChips","click",function(e){var b=e.target.closest("[data-v]"),c=a.ctx();if(!b||!c||!bets(c))return;bet=Math.min(maxBet(c),bet+ +b.dataset.v);allAt=0;a.paint();});
    a.on("bClr","click",function(){bet=0;allAt=0;a.paint();});
    a.on("bSame","click",function(){var c=a.ctx();if(c&&bets(c)){bet=Math.min(maxBet(c),last);allAt=0;a.paint();}});
    a.on("bBet","click",function(){var c=a.ctx();if(!c||!bets(c)||!bet)return;if(bet===c.s.chips[c.me]&&bet>0&&!(Date.now()-allAt<4000)){allAt=Date.now();a.paint();return;}last=bet;a.act({k:"bet",v:bet});});
    a.on("bHit","click",function(){a.act({k:"hit"});});a.on("bStand","click",function(){a.act({k:"stand"});});a.on("bDbl","click",function(){a.act({k:"double"});});
    document.addEventListener("keydown",function(e){
      if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||!$("modal").hidden||$("play").hidden||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
      var id={KeyH:"bHit",KeyS:"bStand",KeyD:"bDbl",Enter:"bBet",Digit1:"0",Digit2:"1",Digit3:"2",Digit4:"3"}[e.code];if(!id)return;
      if(id==="bBet"&&e.target.tagName==="BUTTON")return;
      var b=id.length===1?$("bChips").children[+id]:$(id);if(b&&b.offsetParent&&!b.disabled){e.preventDefault();b.click();}
    });
  }
});
})();
