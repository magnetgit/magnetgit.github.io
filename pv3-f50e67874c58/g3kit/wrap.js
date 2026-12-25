/* 연말 결산: 라운지 요트 다이스에 있던 결산(wrap / wrap_more)과 새 3D 게임 결산(wrap_g3), 인기 게임 순위(wrap_top)를 한 번에 보여 줍니다.
   12월 20일 ~ 1월 15일에는 첫 화면에서 기기마다 한 해에 한 번 저절로 열리고, 첫 화면 위쪽 버튼으로 언제든 다시 볼 수 있어요.
   ?wrap=2026 으로 아무 때나 열어 볼 수 있어요. 숫자는 그때그때 서버가 셉니다. 번쩍이는 효과는 없습니다. */
(function(){
"use strict";
var N=window.G3NET,W={yr:0,i:0,S:[],seq:0},ov=null,btn=null;
var DOW=["일","월","화","수","목","금","토"],GN={bowling:"볼링",golf:"골프",pool:"포켓볼",carom:"3구·4구",ludo:"루도",darts:"다트",yut:"윷놀이",hockey:"에어하키",tabletennis:"탁구",freecell:"프리셀",spider:"스파이더",klondike:"클론다이크",crossword:"십자말풀이",mines:"지뢰찾기 대전",omok:"오목",alkkagi:"알까기",curling:"컬링",quiz:"퀴즈쇼",hills:"눈썰매 배달",pinball:"도깨비 야시장 핀볼",snowdef:"눈고개 수비대",archery:"바람 양궁",board:"털뭉치 보더즈",baseball:"한방 야구",plane:"다락방 비행기",blackjack:"블랙잭",holdem:"텍사스 홀덤",mage:"견습 냥법사"},
    GE={bowling:"🎳",golf:"⛳",pool:"🎱",carom:"🔴",ludo:"🎲",darts:"🎯",yut:"🪵",hockey:"🏒",tabletennis:"🏓",freecell:"🃏",spider:"🕸️",klondike:"♦️",crossword:"✏️",mines:"🚩",omok:"⚫",alkkagi:"⚫",curling:"🥌",quiz:"❓",hills:"🐧",pinball:"🏮",snowdef:"🏔️",archery:"🏹",board:"🏂",baseball:"⚾",plane:"🛩️",blackjack:"🂡",holdem:"♠️",mage:"🎃"},
    GBG={bowling:"linear-gradient(160deg,#3b2a6b,#120c26)",golf:"linear-gradient(160deg,#2f6b33,#0b230c)",pool:"linear-gradient(160deg,#1f7a52,#06261a)",carom:"linear-gradient(160deg,#2a62a8,#071a33)",ludo:"linear-gradient(160deg,#a93a2a,#2a0c08)",darts:"linear-gradient(160deg,#7a3b1f,#1f0d05)",yut:"linear-gradient(160deg,#c8452f,#2a120a)",hockey:"linear-gradient(160deg,#1f5f8a,#06121f)",tabletennis:"linear-gradient(160deg,#1f5fa8,#0a1626)",freecell:"linear-gradient(160deg,#2f7a4a,#08200f)",spider:"linear-gradient(160deg,#3b3f6b,#0b0c1f)",crossword:"linear-gradient(160deg,#1f6a5c,#0a2620)",klondike:"linear-gradient(160deg,#2f6b8a,#08161f)",mines:"linear-gradient(160deg,#4f8a3c,#14260c)",omok:"linear-gradient(160deg,#b98336,#2b1d14)",alkkagi:"linear-gradient(160deg,#a8743a,#2a1806)",curling:"linear-gradient(160deg,#2c6f8a,#06202b)",quiz:"linear-gradient(160deg,#3a3f9a,#0b1020)",hills:"linear-gradient(160deg,#4f86b8,#14223c)",snowdef:"linear-gradient(160deg,#3f6fa8,#0b1a33)",pinball:"linear-gradient(160deg,#b8582a,#1a1230)",archery:"linear-gradient(160deg,#c9824a,#1b2030)",plane:"linear-gradient(160deg,#c2553f,#2a120c)",baseball:"linear-gradient(160deg,#2f7a4a,#0a2014)",board:"linear-gradient(160deg,#5cb4e8,#14284e)",blackjack:"linear-gradient(160deg,#1c7a55,#06261a)",holdem:"linear-gradient(160deg,#274f86,#0a1830)",mage:"linear-gradient(160deg,#5a2a8a,#140a24)"};
/* 인기 순위(wrap_top)에는 3D 새 게임이 아닌 것도 나옴 */
var TN={yacht:"요트 다이스",onecard:"원카드",rogue:"요트 로그라이크"},TE={yacht:"🎲",onecard:"🃏",rogue:"⛵"};
function gname(k){return TN[k]||GN[k];}
function gicon(k){return TE[k]||GE[k];}
/* 받침 있으면 '이었어요', 없으면 '였어요' */
function iera(w){var c=String(w||"").charCodeAt(String(w||"").length-1)-0xAC00;return c>=0&&c<11172&&c%28?"이":"여";}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function nm(n,u){var D=window.G3DECO;return D?D.nickHTML(n||"",u):esc(n);}
function dt(s){var d=new Date(s);return (d.getMonth()+1)+"월 "+d.getDate()+"일";}
function windowYear(){var d=new Date(),m=d.getMonth(),day=d.getDate();return m===11&&day>=20?d.getFullYear():m===0&&day<=15?d.getFullYear()-1:0;}
function list(a,v){return a.length?'<ul class="wlist">'+a.map(function(t,i){return '<li><span class="r">'+(i+2)+'</span><span class="n">'+nm(t.nm,t.user_id)+'</span><span class="v">'+v(t)+'</span></li>';}).join("")+'</ul>':"";}
function grid(cells){return '<div class="wgrid">'+cells.filter(Boolean).join("")+'</div>';}
function cell(b,s,wide){return '<div'+(wide?' style="grid-column:span 2"':'')+'><b>'+b+'</b><span>'+s+'</span></div>';}

/* 인기 게임 순위: 1위는 크게, 2~10위는 막대로. 판 수가 같으면 같은 등수 */
function topSlide(T){
  var a=T[0],mx=a.n,rk=1,rows=T.slice(0,10).map(function(t,i){if(i&&t.n<T[i-1].n)rk=i+1;t.rk=rk;return t;});
  return '<div class="we">올해의 인기 게임</div><div class="wemoji" style="font-size:42px">'+gicon(a.game)+'</div><div class="wname">'+gname(a.game)+'</div><p class="wsub">올해 <b>'+a.n+'판</b>으로 가장 많이 했어요.</p>'+
    (rows.length>1?'<ul class="wrank">'+rows.slice(1).map(function(t){return '<li><span class="r">'+t.rk+'</span><span class="n">'+gicon(t.game)+" "+gname(t.game)+'</span><span class="v">'+t.n+'판</span><i style="width:'+Math.max(3,Math.round(t.n/mx*100))+'%"></i></li>';}).join("")+'</ul>':"")+
    '<p class="wsub" style="font-size:12.5px;opacity:.8">혼자, 봇과, 사람끼리 끝까지 한 판을 모두 셌어요.</p>';
}
function slides(w,x,g,uid,top){
  var S=[];w=w||{};x=x||{};
  /* 순위가 있으면 새 3D 게임 장면의 판 수도 같은 숫자를 씀(손님이 한 판까지) */
  var T=((top&&top.games)||[]).filter(function(t){return gname(t.game)&&t.n>0;}),TM={};T.forEach(function(t){TM[t.game]=t.n;});
  var g3t=T.length?T.reduce(function(s,t){return s+(GN[t.game]?t.n:0);},0):g&&g.total||0;
  S.push({bg:"linear-gradient(160deg,#0f4a3f,#07241f)",h:'<div class="wemoji">🎲</div><div class="we">게임 라운지</div><h2 id="wrapHead">'+W.yr+' 결산</h2>'+
    '<p class="wsub">'+(w.games?'올해 우리는 요트 다이스를 온라인에서<br><b>'+w.games+'판</b> 함께 굴렸어요.':'올해 라운지에서 함께한 한 해를 돌아봐요.')+'</p>'+
    grid([cell(w.players||0,"요트를 함께한 사람"),cell(w.bot_games||0,"요트봇과 한 판"),w.yachts?cell(w.yachts+"번","올해 나온 요트",1):"",g3t?cell(g3t+"판","새 3D 게임에서 한 판",1):""])});
  if(T.length)S.push({bg:"linear-gradient(160deg,#7a3f12,#241004)",h:topSlide(T)});
  var tw=w.top_wins||[];
  if(tw.length)S.push({bg:"linear-gradient(160deg,#5a3d0b,#1d1203)",h:'<div class="we">요트 챔피언</div><div class="wemoji">🏆</div><div class="wname">'+nm(tw[0].nm,tw[0].user_id)+'</div><div class="wbig">'+tw[0].w+'승</div><p class="wsub">'+tw[0].g+'판 중 <b>'+tw[0].w+'번</b> 1등을 했어요.</p>'+list(tw.slice(1),function(t){return t.w+"승";})});
  var tg=w.top_games||[];
  if(tg.length)S.push({bg:"linear-gradient(160deg,#1f3c7a,#0a1430)",h:'<div class="we">개근상</div><div class="wemoji">📅</div><div class="wname">'+nm(tg[0].nm,tg[0].user_id)+'</div><div class="wbig">'+tg[0].g+'판</div><p class="wsub">올해 요트 테이블에 가장 많이 앉은 사람이에요.</p>'+list(tg.slice(1),function(t){return t.g+"판";})});
  if(w.high)S.push({bg:"linear-gradient(160deg,#7a1f33,#2a0610)",h:'<div class="we">올해의 최고 점수</div><div class="wbig">'+w.high.score+'</div><div class="wname">'+nm(w.high.nm,w.high.user_id)+'</div><p class="wsub">'+dt(w.high.played_at)+', '+w.high.players+'명이 한 판에서 나온 점수예요.</p>'});
  if(w.avg_king||w.rate_king)S.push({bg:"linear-gradient(160deg,#4d2a80,#170a2e)",h:'<div class="we">꾸준함의 왕</div>'+
    (w.avg_king?'<p class="wsub">평균 점수 1위</p><div class="wname">'+nm(w.avg_king.nm,w.avg_king.user_id)+'</div><div class="wbig" style="font-size:48px">'+Math.round(w.avg_king.avg)+'점</div>':"")+
    (w.rate_king?'<p class="wsub">승률 1위 · '+w.rate_king.g+'판 '+w.rate_king.w+'승</p><div class="wname">'+nm(w.rate_king.nm,w.rate_king.user_id)+' <span style="color:#ffe08a">'+w.rate_king.rate+'%</span></div>':"")+
    '<p class="wsub" style="font-size:12.5px;opacity:.8">5판 이상 한 사람 중에서 뽑았어요.</p>'});
  if(w.rival&&w.rival.n>=2)S.push({bg:"linear-gradient(160deg,#8a3b12,#2a0f03)",h:'<div class="we">올해의 라이벌</div><div class="wemoji">⚔️</div><div class="wvs"><span>'+nm(w.rival.na,w.rival.ua)+'</span><i>VS</i><span>'+nm(w.rival.nb,w.rival.ub)+'</span></div><p class="wsub">같은 판에서 <b>'+w.rival.n+'번</b> 만났어요.<br>맞대결 성적 <b>'+w.rival.wa+' : '+w.rival.wb+'</b></p>'});
  if(w.month||w.dow||w.hour)S.push({bg:"linear-gradient(160deg,#0f5a63,#04201f)",h:'<div class="we">가장 뜨거웠던 때</div><div class="wemoji">🔥</div>'+
    grid([w.month?cell(w.month.m+"월",w.month.n+"판"):"",w.dow?cell(DOW[w.dow.d]+"요일",w.dow.n+"판"):"",w.hour?cell(w.hour.h+"시","가장 많이 모인 시간 · "+w.hour.n+"판",1):""])});
  if(w.yacht_king)S.push({bg:"linear-gradient(160deg,#6b4a12,#1d1203)",h:'<div class="we">요트 왕</div><div class="wemoji">🛥️</div><div class="wname">'+nm(w.yacht_king.nm,w.yacht_king.user_id)+'</div><div class="wbig">'+w.yacht_king.y+'번</div><p class="wsub">올해 요트를 가장 많이 굴렸어요.</p>'});
  if(x.oc_games||x.oc_bot_games)S.push({bg:"linear-gradient(160deg,#7a1424,#240509)",h:'<div class="we">원카드</div><div class="wemoji">🃏</div>'+grid([cell((x.oc_games||0)+"판","온라인 원카드"),cell((x.oc_bot_games||0)+"판","원카드 봇전")])+
    (x.oc_king?'<p class="wsub">원카드 챔피언</p><div class="wname">'+nm(x.oc_king.nm,x.oc_king.user_id)+'</div><p class="wsub">'+x.oc_king.g+'판 중 <b>'+x.oc_king.w+'번</b> 1등</p>':"")});
  /* 새 3D 게임 */
  var GS=(g&&g.games)||{},cnt=function(k){var o=GS[k];return T.length?TM[k]||0:o?o.g+o.bot:0;},
    ks=Object.keys(GN).filter(cnt).sort(function(a,b){return cnt(b)-cnt(a);}),many=ks.length>8,fav=T.length?ks[0]:g&&g.fav&&g.fav.game;
  if(ks.length){
    S.push({bg:"linear-gradient(160deg,#2a3f6b,#0a1226)",h:'<div class="we">새 3D 게임</div>'+(many?"":'<div class="wemoji">✨</div>')+'<p class="wsub">올해 새로 문을 연 테이블에서<br><b>'+g3t+'판</b>을 했어요.</p>'+
      grid(ks.map(function(k){var o=GS[k]||{};return cell(GE[k]+" "+cnt(k)+"판",GN[k]+(o.g&&!many?" · 사람끼리 "+o.g:""));})).replace('class="wgrid"','class="wgrid'+(many?" many":"")+'"')+
      (GN[fav]?'<p class="wsub">그중 가장 인기 있던 게임은 <b>'+GN[fav]+'</b>'+(iera(GN[fav])==="이"?"이었어요":"였어요")+'.</p>':"")});
    ks.forEach(function(k){var o=GS[k];if(!o||!o.king&&!o.top)return;
      S.push({bg:GBG[k],h:'<div class="we">'+GN[k]+' 챔피언</div><div class="wemoji">'+GE[k]+'</div>'+
        (o.king?'<div class="wname">'+nm(o.king.nm,o.king.user_id)+'</div><div class="wbig">'+o.king.w+'승</div><p class="wsub">사람끼리 한 '+o.king.g+'판 중 <b>'+o.king.w+'번</b> 1등을 했어요.</p>':"")+
        (o.top&&(!o.king||o.top.user_id!==o.king.user_id)?'<p class="wsub">가장 많이 한 사람 · <b>'+nm(o.top.nm,o.top.user_id)+'</b> '+o.top.g+'판</p>':"")+
        '<p class="wsub" style="font-size:12.5px;opacity:.8">'+o.people+'명이 함께했어요.</p>'});});
  }
  if(x.att_total)S.push({bg:"linear-gradient(160deg,#1d5b8a,#061a2e)",h:'<div class="we">출석부</div><div class="wemoji">🗓️</div><div class="wbig">'+x.att_total+'번</div><p class="wsub">'+x.att_people+'명이 출석 도장을 찍었어요.</p>'+
    ((x.att_top||[]).length?'<ul class="wlist">'+x.att_top.map(function(t,i){return '<li><span class="r">'+(i+1)+'</span><span class="n">'+nm(t.nm,t.user_id)+'</span><span class="v">'+t.n+'일</span></li>';}).join("")+'</ul>':"")});
  if(x.ach_total)S.push({bg:"linear-gradient(160deg,#6b4a12,#1d1203)",h:'<div class="we">업적 사냥</div><div class="wemoji">🏅</div><div class="wbig">'+x.ach_total+'개</div><p class="wsub">올해 모두가 받은 업적이에요.</p>'+
    (x.ach_rare?'<p class="wsub">가장 드문 업적 · 전체 유저의 '+x.ach_rare.pct+'%</p><div class="wname">'+esc(x.ach_rare.name)+'</div>'+((x.ach_rare.who||[]).length?'<p class="wsub">'+x.ach_rare.who.map(esc).join(", ")+'님이 해냈어요.</p>':""):"")});
  var KIND={dice:"주사위",felt:"펠트",nick:"닉네임",title:"칭호",cback:"카드 뒷면",cface:"카드 앞면"};
  if(x.buys)S.push({bg:"linear-gradient(160deg,#4d2a80,#170a2e)",h:'<div class="we">꾸미기 상점</div><div class="wemoji">🛍️</div>'+grid([cell(x.buys+"개","팔린 꾸미기"),cell(x.spent+"P","쓴 포인트")])+
    (x.hot_item?'<p class="wsub">가장 인기 있던 꾸미기</p><div class="wname">'+esc(x.hot_item.name)+'</div><p class="wsub">'+(KIND[x.hot_item.kind]||"꾸미기")+' · '+x.hot_item.n+'명이 샀어요</p>':"")});
  /* 나 */
  var me=w.me,xm=x.me,gm=g&&g.me,D=window.G3DECO,tt=D&&uid?D.titleHTML(uid):"";
  if(me&&(me.g||me.bot_g))S.push({bg:"linear-gradient(160deg,#165a4d,#062019)",h:'<div class="we">나의 '+W.yr+' · 요트</div><div class="wname">'+nm(me.nm,uid)+'</div>'+
    grid([cell(me.g+"판","온라인 판"),cell(me.w+"승","1등"+(me.rank_w&&me.g?" · "+me.of+"명 중 "+me.rank_w+"위":"")),me.best?cell(me.best.score,"최고 점수 · "+dt(me.best.played_at)):"",cell(me.yachts+"번","굴린 요트"),cell(me.bot_w+"/"+me.bot_g,"요트봇 승리"),cell(me.ach+"개","받은 업적")])});
  if(gm){var mk=Object.keys(GN).filter(function(k){var o=gm[k];return o&&(o.g||o.bot_g);});
    if(mk.length)S.push({bg:"linear-gradient(160deg,#2a3f6b,#0a1226)",h:'<div class="we">나의 '+W.yr+' · 새 3D 게임</div>'+
      grid(mk.map(function(k){var o=gm[k];return cell(GE[k]+" "+(o.w+o.bot_w)+"/"+(o.g+o.bot_g),GN[k]+" 1등 / 판"+(o.bot_g?" (봇 "+o.bot_g+")":""));}))});}
  if(xm&&(xm.att||xm.oc_g||xm.items||xm.points))S.push({bg:"linear-gradient(160deg,#165a4d,#062019)",h:'<div class="we">나의 '+W.yr+' · 하나 더</div>'+(tt?'<div class="wname">'+tt+'</div><p class="wsub">대표 칭호</p>':"")+
    grid([cell(xm.att+"일","출석"+(xm.att_rank?" · "+xm.att_rank+"위":"")),cell(xm.oc_w+"/"+xm.oc_g,"원카드 1등 / 판"),cell(xm.points+"P","지금 포인트"),cell(xm.items+"개","가진 꾸미기"+(xm.titles?" · 칭호 "+xm.titles:"")),
      xm.rare?cell(esc(xm.rare.name),"내가 받은 가장 드문 업적 · 전체 유저의 "+xm.rare.pct+"%",1):""])});
  S.push({bg:"linear-gradient(160deg,#0f4a3f,#07241f)",h:'<div class="wemoji">🎉</div><h2>내년에도<br>같이 놀아요!</h2><p class="wsub">이 화면은 첫 화면 위쪽의 <b>'+W.yr+' 결산</b> 버튼으로 언제든 다시 볼 수 있어요.</p>'});
  return S;
}
function build(){
  if(ov) return;ov=document.createElement("div");ov.id="g3wrap";ov.hidden=true;
  ov.innerHTML='<div class="wbox" role="dialog" aria-modal="true" aria-labelledby="wrapHead"><div class="wtop"><span class="wprog"></span><button class="wx" type="button" aria-label="닫기">✕</button></div><div class="wslide" aria-live="polite"></div><div class="wnav"><button class="btn sm ghost wprev" type="button">이전</button><span class="wdots"></span><button class="btn sm pri wnext" type="button">다음</button></div></div>';
  document.body.appendChild(ov);
  ov.querySelector(".wx").onclick=close;ov.querySelector(".wnext").onclick=function(){step(1);};ov.querySelector(".wprev").onclick=function(){step(-1);};
  ov.addEventListener("click",function(e){if(e.target===ov)close();});
  var sl=ov.querySelector(".wslide"),sx=null;
  sl.addEventListener("click",function(e){var r=sl.getBoundingClientRect();step(e.clientX<r.left+r.width*.3?-1:1);});
  sl.addEventListener("touchstart",function(e){sx=e.touches[0].clientX;},{passive:true});
  sl.addEventListener("touchend",function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>50){e.preventDefault();step(dx<0?1:-1);}});
  document.addEventListener("keydown",function(e){if(ov.hidden)return;if(e.key==="ArrowRight")step(1);else if(e.key==="ArrowLeft")step(-1);else if(e.key==="Escape")close();});
}
function show(){
  var n=W.S.length;W.i=Math.max(0,Math.min(n-1,W.i));var s=W.S[W.i];
  ov.querySelector(".wslide").innerHTML=s.h;ov.querySelector(".wslide").scrollTop=0;ov.querySelector(".wbox").style.setProperty("--wbg",s.bg);
  ov.querySelector(".wprog").innerHTML=W.S.map(function(_,k){return '<i class="'+(k<=W.i?"on":"")+'"></i>';}).join("");
  ov.querySelector(".wdots").textContent=(W.i+1)+" / "+n;ov.querySelector(".wprev").disabled=W.i===0;ov.querySelector(".wnext").textContent=W.i===n-1?"닫기":"다음";
}
function step(d){if(!W.S.length)return;if(d>0&&W.i===W.S.length-1){close();return;}W.i+=d;show();}
function close(){if(ov)ov.hidden=true;}
function msg(t){ov.querySelector(".wslide").innerHTML='<p class="wsub">'+t+'</p>';ov.querySelector(".wprog").innerHTML="";ov.querySelector(".wdots").textContent="";}
function open(yr){
  build();var seq=++W.seq;W.yr=yr;W.i=0;W.S=[];ov.hidden=false;ov.querySelector(".wbox").style.removeProperty("--wbg");msg("결산을 모으는 중…");
  if(!N||!N.sb){msg("기록 서버에 연결하지 못했어요. 잠시 후 다시 열어 주세요.");return;}
  function q(c,n){return c.rpc(n,{yr:yr}).then(function(r){return r.error?null:r.data;},function(){return null;});}
  var uid=null;
  Promise.all([N.sb(),N.account?N.account().then(null,function(){return null;}):null]).then(function(a){var c=a[0];uid=a[1]&&a[1].uid||null;
    return Promise.all([c.rpc("wrap",{yr:yr}).then(function(r){if(r.error)throw r.error;return r.data;}),q(c,"wrap_more"),q(c,"wrap_g3"),q(c,"wrap_top")]);
  }).then(function(r){
    if(seq!==W.seq)return;var w=r[0]||{},x=r[1]||{},g=r[2];
    /* 이름에 칭호·닉네임 효과: 나오는 사람들 것을 먼저 한 번에 불러 둠 */
    var ids={};JSON.stringify([w,x,g],function(k,v){if((k==="user_id"||k==="ua"||k==="ub")&&typeof v==="string")ids[v]=1;return v;});if(uid)ids[uid]=1;
    var D=window.G3DECO;return Promise.resolve(D&&D.prep?D.prep(Object.keys(ids)):0).then(function(){if(seq!==W.seq)return;W.S=slides(w,x,g,uid,r[3]);show();});
  }).then(null,function(){if(seq===W.seq)msg("결산을 불러오지 못했어요.<br>기록 서버가 잠시 쉬고 있을 수 있어요. 잠시 후 다시 열어 주세요.");});
}
window.G3WRAP={
  open:open,
  /* mount 앞에 결산 버튼을 둠. 기간 안이면 기기마다 한 해에 한 번 저절로 열림(라운지 요트 다이스와 같은 표시를 씀) */
  init:function(o){o=o||{};
    var q=+new URLSearchParams(location.search).get("wrap"),yr=q>=2026&&q<=2100?q:windowYear();if(!yr)return;
    btn=document.createElement("button");btn.type="button";btn.className="btn g3wrapB";btn.textContent="🎉 "+yr+" 결산 보기";btn.onclick=function(){open(yr);};
    if(o.mount&&o.mount.parentNode)o.mount.parentNode.insertBefore(btn,o.mount.nextSibling);
    var k="yd-wrap-"+yr,seen=null;try{seen=localStorage.getItem(k);}catch(e){}
    if(q||!seen){try{localStorage.setItem(k,"1");}catch(e){}setTimeout(function(){open(yr);},1200);}
  }
};
})();
