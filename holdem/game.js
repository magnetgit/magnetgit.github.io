/* 텍사스 홀덤 3D: 탁자 위 배치와 단추. 방·기록·상점은 ../tablekit/tgame.js, 규칙은 engine.js */
(function(){
"use strict";
var H=window.TH,A=null,to=0,turnKey="",allAt=0;
var RANKS=[["로열 플러시","같은 무늬 10 J Q K A"],["스트레이트 플러시","같은 무늬로 이어진 다섯 장"],["포카드","같은 숫자 네 장"],["풀 하우스","트리플 + 원 페어"],["플러시","같은 무늬 다섯 장"],["스트레이트","이어진 숫자 다섯 장"],["트리플","같은 숫자 세 장"],["투 페어","페어 두 개"],["원 페어","같은 숫자 두 장"],["하이 카드","아무것도 아니면 가장 높은 카드"]];
/* 자리(나부터 시계 방향). b=건 칩, k=가진 칩, d=딜러 버튼 */
function spots(n,P){
  var me=P?{x:.2,z:4.45,s:1.5,bx:.2,bz:2.65,kx:-2.5,kz:4,cs:1,bs:.85,dx:2.35,dz:3.6}:{x:0,z:2.95,s:1.25,bx:0,bz:1.6,kx:-2.9,kz:3.1,cs:1,bs:.9,dx:1.9,dz:2.5},L,T,R;
  if(P){
    L={x:-2.7,z:-3,s:.92,bx:-2.2,bz:-1.35,kx:-3.2,kz:-1.9,cs:.6,bs:.7,dx:-1.35,dz:-2.5};R={x:2.7,z:-3,s:.92,bx:2.2,bz:-1.35,kx:3.2,kz:-1.9,cs:.6,bs:.7,dx:1.35,dz:-2.5};
    T={x:0,z:-5,s:.92,bx:0,bz:-2.75,kx:0,kz:-3.75,cs:.6,bs:.7,dx:1.15,dz:-4.5};
  }else{
    L={x:-5.75,z:-.35,s:.95,bx:-3.85,bz:.95,kx:-5.7,kz:1.15,cs:.8,bs:.8,dx:-4.45,dz:.45};R={x:5.75,z:-.35,s:.95,bx:3.85,bz:.95,kx:5.7,kz:1.15,cs:.8,bs:.8,dx:4.45,dz:.45};
    T={x:0,z:-3.05,s:.9,bx:2.5,bz:-2.2,kx:-2.2,kz:-3.05,cs:.75,bs:.8,dx:1.5,dz:-3.2};
  }
  if(n===3)return [me,L,R];
  return [me].concat(n===2?[T]:n===4?[L,T,R]:[]);
}
function mid(P){return P?{x:0,z:.15,s:.98,d:.9*.98+.12,pot:{x:0,z:1.4,s:.85},deck:{x:3.1,z:1.5,s:.55},muck:{x:3.1,z:1.5}}:{x:0,z:-.6,s:1.12,d:1.24,pot:{x:2.3,z:.95,s:.95},deck:{x:-2.4,z:.95,s:.6},muck:{x:-2.4,z:.95}};}
function ended(s){return s.phase==="show"||s.phase==="over";}
function sumBets(s){var t=0;for(var k in s.bet)t+=s.bet[k];return t;}
/* 이긴 사람마다(비기면 여럿) 족보를 이루는 다섯 장 */
function winFive(s){if(!ended(s)||s.board.length<3)return null;var o=null;s.win.forEach(function(w){var h=s.show[w.id];if(h){o=o||{};o[w.id]=H.best5(h.concat(s.board));}});return o;}

function scene(c){
  var s=c.s,P=c.P,S=spots(c.list.length,P),M=mid(P),cards=[],chips=[],glow=null,btn=null,K="h"+s.hn+":",end=ended(s),five=winFive(s),seats={},n=c.list.length,iD=c.list.indexOf(s.dealer),look0=c.look(c.me);
  c.list.forEach(function(id,i){
    var q=S[i],mine=i===0&&c.inGame,sh=s.show[id],h=sh||(mine?c.hand:[]),fold=s.folded[id],lk=c.look(id);seats[id]=q;
    if(s.hold[id]&&(!fold||mine&&!end)) for(var k=0;k<2;k++){
      var hit=five&&five[id]&&h[k]&&five[id].indexOf(h[k])>=0,d=mine?.98:sh?.9:.5;
      cards.push({k:K+id+":"+k,c:h[k]||null,x:q.x+(k-.5)*d*q.s,z:q.z-(hit?.12:0),y:k*.014+(hit?.12:0),s:q.s,rot:mine?0:(k?-.06:.06),face:lk.face||null,back:lk.back||null,dim:!!fold||!!(five&&sh&&!hit),
        wait:(s.board.length?0:350)+(sh&&!mine?k*160:0)+(sh?0:((i-iD-1+n*2)%n+k*n)*110),gap:0});
    }
    if(s.chips[id]>0)chips.push({k:"bank:"+id,amt:s.chips[id],x:q.kx,z:q.kz,s:q.cs});
    if(!end&&s.bet[id]>0)chips.push({k:"bet:"+id,amt:s.bet[id],x:q.bx,z:q.bz,s:q.bs,src:{x:q.kx,z:q.kz}});
    if(s.turn===id)glow={x:q.x,z:q.z,w:4.8*q.s,h:3.4*q.s};
    if(s.dealer===id)btn={x:q.dx,z:q.dz};
  });
  s.board.forEach(function(b,i){var hit=five&&Object.keys(five).some(function(w){return five[w].indexOf(b)>=0;});cards.push({k:K+"b"+i,c:b,x:M.x+(i-2)*M.d,z:M.z-(hit?.14:0),y:hit?.12:0,s:M.s,face:look0.face||null,back:look0.back||null,dim:!!(five&&!hit),wait:380,gap:170});});
  var pot=end?0:s.pot-sumBets(s);if(pot>0)chips.push({k:"pot",amt:pot,x:M.pot.x,z:M.pot.z,s:M.pot.s});
  return {cards:cards,chips:chips,rings:[],glow:glow,btn:btn,deck:M.deck,muck:M.muck,back:look0.back||null,
    sink:function(k){if(k.indexOf("bank:")===0)return null;if(end&&s.win[0]){var w=seats[s.win[0].id];return w&&{x:w.kx,z:w.kz};}return k==="pot"?null:{x:M.pot.x,z:M.pot.z};}};
}
function handText(c){if(c.hand.length<2)return "";return H.handName(H.eval(c.hand.concat(c.s.board)));}
function tags(c){
  var s=c.s,P=c.P,S=spots(c.list.length,P),M=mid(P),o=[],end=ended(s);
  c.list.forEach(function(id,i){
    var q=S[i],mine=i===0&&c.inGame,w=end?s.win.filter(function(x){return x.id===id;})[0]:null,out=s.out[id]&&!s.show[id],x;
    if(out)x='<span>탈락</span>';
    else{x='<span>칩 '+s.chips[id].toLocaleString()+(s.bet[id]&&!end?' · 건 칩 '+s.bet[id]:'')+'</span>';
      if(w)x+='<u class="up">+'+w.amt+(w.name?" "+w.name:"")+'</u>';
      else if(s.folded[id])x+='<u>폴드</u>';
      else if(s.show[id]&&s.board.length)x+='<u>'+H.handName(H.eval(s.show[id].concat(s.board)))+'</u>';
      else if(s.last[id]&&!end)x+='<u'+(s.last[id]==="올인"?' class="dn"':'')+'>'+c.esc(s.last[id])+'</u>';}
    o.push({id:id,x:mine?(P?q.kx*.95:3.7):q.x,z:mine?(P?q.kz-.8:3.2):q.z-.74*q.s,html:x,cls:(s.turn===id?"on ":"")+(out||s.folded[id]?"out ":"")+(mine?"mine":P?"sm":"")});
  });
  if(!end&&s.pot)o.push({x:M.pot.x,z:M.pot.z+.35,html:'팟 '+s.pot.toLocaleString(),cls:"pot"});
  return o;
}
function lim(c){var s=c.s,m=s.bet[c.me]||0,max=m+s.chips[c.me];return {max:max,min:Math.min(max,s.cur+s.minRaise),need:s.cur-m};}
function clampTo(v,L){v=Math.round(v/10)*10;return Math.max(L.min,Math.min(L.max,v));}
function controls(c){
  var s=c.s,$=A.$,turn=c.live&&s.phase==="bet"&&s.turn===c.me,key=c.G.gid+":"+s.tk,L=c.inGame?lim(c):{max:0,min:0,need:0},t="",canUp=turn&&L.max>s.cur;
  if(turnKey!==key){turnKey=key;to=L.min;allAt=0;}
  to=canUp?clampTo(to,L):to;
  $("bFold").disabled=!turn;$("bCall").disabled=!turn;$("bRaise").disabled=!canUp;
  $("bCall").textContent=turn&&L.need>0?(L.need>=s.chips[c.me]?"올인 콜 "+s.chips[c.me]:"콜 "+L.need):"체크";
  var all=canUp&&to>=L.max;
  $("bRaise").textContent=!canUp?"레이즈":all?(Date.now()-allAt<4000?"한 번 더 누르면 올인":"올인 "+L.max):(s.cur?"레이즈 ":"베팅 ")+to;
  var r=$("rng");r.disabled=!canUp||L.min>=L.max;r.min=L.min;r.max=Math.max(L.min,L.max);r.step=1;if(document.activeElement!==r||+r.value!==to)r.value=canUp?to:L.min;
  Array.prototype.forEach.call($("quick").children,function(b){b.disabled=!canUp;});
  if(s.phase==="over")t="게임 끝";
  else if(s.phase==="show"){var w=s.win[0];t=s.win.length>1?s.win.map(function(x){return c.nm(x.id)+" +"+x.amt;}).join(", "):w?c.nm(w.id)+"님 +"+w.amt+(w.name?" · "+w.name:""):"";}
  else if(s.phase==="run")t="모두 올인! 남은 카드를 여는 중";
  else if(turn)t="내 차례"+(L.need>0?" · 콜하려면 "+Math.min(L.need,s.chips[c.me]):"");
  else if(s.turn)t=c.nm(s.turn)+"님 차례";
  if(c.inGame&&s.out[c.me])t="탈락 · "+t;
  var hn=c.inGame&&!s.folded[c.me]&&!s.out[c.me]?handText(c):"";
  $("fTurn").textContent=t+(hn&&s.phase!=="show"&&s.phase!=="over"?"  |  내 패: "+hn:"");$("fTurn").classList.toggle("my",turn);
}
function event(e,c,o){
  var s=c.s;
  if(e.k==="fold")o.sfx("cthrow");else if(e.k==="check")o.sfx("knock");
  else if(e.k==="allin"){o.sfx("allin");o.toast(e.text,"bad",1600);}
  else if(e.k==="deal")o.toast(s.hn+" / "+s.hands+" 판 · 블라인드 "+s.sb+"/"+s.bb,"",1500);
  else if(e.k==="board"&&s.phase!=="bet")o.sfx("cflip");
  else if(e.k==="show"||e.k==="take"){var me=s.win.some(function(w){return w.id===c.me;});o.toast(e.text,me?"good":"",2600);o.sfx(me?"win":"chips");}
  if(s.turn===c.me&&e===s.ev[s.ev.length-1])o.sfx("turn");
}
window.TGAME({
  engine:H,game:"holdem",name:"텍사스 홀덤",key:"th3",min:2,unit:"판",handId:function(s){return s.hn;},
  desc:"1,000칩으로 시작해 10판 뒤 칩이 많은 사람이 이깁니다. 블라인드 10/20, 3판마다 두 배. 칩은 판마다 새로 받는 놀이용이라 현금 가치가 없습니다.",
  soloText:"봇과 10판을 겨룹니다. 블라인드는 3판마다 두 배가 되고, 시간 제한은 없습니다.",
  mode:function(s){return s.hn+"/"+s.hands+" 판 · "+s.sb+"/"+s.bb;},
  table:{shape:"oval",shoe:false,size:{l:[8.1,4.4],p:[4.35,6.5]},bg:"#10131c",felt:["#274f86","#12294d"],rim:"#3b2317",pad:"#1c1d24",floor:["#231d2b","#33293f"],
    print:function(x,G){
      var M=mid(G.P),i,w=M.s*.98,h=M.s*1.38;x.save();x.scale(.01,.01);x.strokeStyle="#9fc0ee";x.globalAlpha=.3;x.lineWidth=3;
      for(i=0;i<5;i++){x.beginPath();x.roundRect((M.x+(i-2)*M.d-w/2)*100,(M.z-h/2)*100,w*100,h*100,9);x.stroke();}
      x.globalAlpha=.22;x.lineWidth=4;x.beginPath();x.ellipse(0,0,G.RX*100-95,G.RZ*100-95,0,0,7);x.stroke();
      x.globalAlpha=.4;x.fillStyle="#cfe0fa";x.textAlign="center";x.textBaseline="middle";x.font="800 "+(G.P?30:34)+"px 'Malgun Gothic',system-ui,sans-serif";x.fillText("텍 사 스  홀 덤",0,(M.z-h/2)*100-(G.P?40:34));x.restore();
    }},
  scene:scene,tags:tags,controls:controls,event:event,reset:function(){turnKey="";},
  demo:function(back,face,big,G){
    var P=G.P,M=mid(P),l=["S10","SJ","SQ","SK","SA"],cs=l.map(function(k,i){return {k:"demo"+i,c:k,x:(i-2)*M.d*(P?1:1.1),z:P?-1:-.7,s:P?.98:1.25,face:face,back:back};});
    cs.push({k:"demob",c:null,x:P?-1.1:-.65,z:P?1.4:1.7,s:1.25,rot:.1,back:back},{k:"demoh",c:"HA",x:P?.25:.8,z:P?1.4:1.7,s:1.25,rot:-.08,y:.02,face:face,back:back});
    return {cards:cs,chips:[{k:"d1",amt:888,x:P?.2:4.2,z:P?3.2:1.6,s:1.05}],deck:M.deck,back:back,rings:[],btn:{x:P?-2.8:-3.6,z:P?1.6:1.7}};
  },
  init:function(a){
    A=a;var $=a.$;
    function up(v){var c=a.ctx();if(!c||!c.inGame)return;to=clampTo(v,lim(c));allAt=0;a.paint();}
    a.on("rng","input",function(e){var c=a.ctx();if(c)up(+e.target.value);});
    a.on("quick","click",function(e){
      var b=e.target.closest("[data-q]"),c=a.ctx();if(!b||!c)return;var s=c.s,L=lim(c),q=b.dataset.q;
      up(q==="min"?L.min:q==="all"?L.max:s.cur+(s.pot+Math.max(0,L.need))*(q==="half"?.5:1));
    });
    a.on("bFold","click",function(){a.act({k:"fold"});});
    a.on("bCall","click",function(){var c=a.ctx();if(c)a.act({k:lim(c).need>0?"call":"check"});});
    a.on("bRaise","click",function(){var c=a.ctx();if(!c)return;var L=lim(c);if(to>=L.max){if(!(Date.now()-allAt<4000)){allAt=Date.now();a.paint();return;}a.act({k:"allin"});}else a.act({k:"raise",v:to});});
    a.on("bHand","click",function(){
      $("mTitle").textContent="족보 (위가 셉니다)";
      $("mBody").innerHTML='<div class="sheetwrap"><table class="sheet"><tbody>'+RANKS.map(function(r,i){return '<tr><td class="num">'+(i+1)+'</td><td class="nm" style="max-width:none">'+r[0]+'</td><td class="dim" style="text-align:left;white-space:normal">'+r[1]+'</td></tr>';}).join("")+'</tbody></table></div>';
      $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
    });
    document.addEventListener("keydown",function(e){
      if(/SELECT|TEXTAREA/.test(e.target.tagName)||e.target.tagName==="INPUT"&&e.target.type!=="range"||!$("modal").hidden||$("play").hidden||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
      var id={KeyF:"bFold",KeyC:"bCall",KeyR:"bRaise"}[e.code],b=id&&$(id);if(b&&!b.disabled){e.preventDefault();b.click();}
    });
  }
});
})();
