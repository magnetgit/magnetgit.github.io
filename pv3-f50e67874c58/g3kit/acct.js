/* 새 게임들이 함께 쓰는 계정 줄: 로그인·가입·로그아웃, 퀘스트, 마이페이지, 상점(게임별 꾸미기 + 칭호·닉네임 효과는 공통 상점), 순위.
   라운지 요트 다이스와 같은 계정·서버 기능을 그대로 씁니다(아이디@yacht-dice.local, quests, quest_claim, attend,
   profile_of, my_points, my_level, leaderboard, g3_rank_board, equip_item). 마이페이지 게임별 전적은 game_record(g3-6-xp-record.sql).
   게임 꾸미기는 게임마다 첫 화면의 '상점'에서, 어디서나 보이는 칭호·닉네임 효과는 계정 줄의 '공통 상점'에서 삽니다.
   쓰는 법: G3ACCT.init({game:"yacht", mount:요소, nick:별명 함수, say:알림 함수}) */
(function(){
"use strict";
var N=window.G3NET,NODB=N.Q.has("nodb"),MAIL="@yacht-dice.local";
var ME_SRC=(document.currentScript&&document.currentScript.src)||"",BASE=ME_SRC.replace(/acct\.js.*$/,""),VER=(/[?&]v=([^&#]+)/.exec(ME_SRC)||[])[1]||"1";
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
var o={},acc=null,me={},box=null,ov=null,busy=false;
/* 계정 줄을 처음부터 다 그린 크기로: 지난번 계정 줄 내용(이름·레벨·승수·알림 수)을 기기에 적어 두었다가
   서버 답을 기다리지 않고 먼저 그리고, 답이 오면 같은 자리에서 바꿔 끼움(줄이 늦게 커지거나 바뀌어 보이지 않게). */
var SNAP="g3-acct-snap",pre=null,LD=false;
function snapRead(){if(NODB||!lsGet("yd-auth"))return null;try{var x=JSON.parse(lsGet(SNAP)||"null");return x&&typeof x.uid==="string"&&x.me?x:null;}catch(e){return null;}}
function snapSave(){if(!acc)return;lsSet(SNAP,JSON.stringify({uid:acc.uid,name:acc.name||"",me:{username:me.username,level:me.level,wins:me.wins,admin:me.admin,admN:me.admN,qleft:me.qleft,frN:me.frN}}));}
var GN={yacht:"요트 다이스",onecard:"원카드",bowling:"볼링",golf:"골프",pool:"포켓볼",carom:"3구·4구",ludo:"루도",darts:"다트",yut:"윷놀이",hockey:"에어하키",tabletennis:"탁구",freecell:"프리셀",spider:"스파이더",klondike:"클론다이크",crossword:"십자말풀이",mines:"지뢰찾기 대전",omok:"오목",alkkagi:"알까기",curling:"컬링",quiz:"퀴즈쇼",hills:"눈썰매 배달",pinball:"도깨비 야시장 핀볼",snowdef:"눈고개 수비대",archery:"바람 양궁",board:"털뭉치 보더즈",baseball:"한방 야구",mage:"견습 냥법사",plane:"다락방 비행기"};
var URL_={yacht:"../yacht/",bowling:"../bowling/",golf:"../golf/",pool:"../pool/",carom:"../carom/",ludo:"../ludo/",darts:"../darts/",yut:"../yut/",hockey:"../hockey/",tabletennis:"../tabletennis/",freecell:"../freecell/",spider:"../spider/",klondike:"../klondike/",crossword:"../crossword/",mines:"../mines/",alkkagi:"../alkkagi/",omok:"../omok/",curling:"../curling/",quiz:"../quiz/",hills:"../hills/",pinball:"../pinball/",snowdef:"../snowdef/",archery:"../archery/",board:"../board/",baseball:"../baseball/",onecard:"/onecard/",raid:"/raid/",rogue:"/yacht-dice/?rg=1",mage:"../mage/",plane:"../plane/"};
var QGO={yacht:"요트 다이스로",rogue:"요트 로그라이크로",onecard:"원카드로",raid:"주사위 원정대로"};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a||{});}).then(function(r){if(r.error)throw r.error;return r.data;});}
function say(t){if(o.say)o.say(t);}
function kst(){return new Date(Date.now()+9*3600e3).toISOString().slice(0,10);}

/* ── 계정 줄 ── */
function paint(){
  if(!box) return;
  if(NODB){box.innerHTML='<span class="g3aWho dim">서버를 쓰지 않는 시험 주소예요.</span>';return;}
  var h,acc0=acc,me0=me;
  if(!LD&&!acc&&pre){acc=pre;me=pre.me;}   /* 서버 답 전: 지난번 모습 */
  var opsL='<button class="g3aLink" data-a="board">게시판'+(window.G3OPS&&window.G3OPS.hasNews()?'<i class="g3aNew" aria-label="새 공지"></i>':'')+'</button><button class="g3aLink" data-a="opn">의견</button>';
  if(!acc) h='<div class="g3aTop"><span class="g3aWho dim">로그인하면 전적·순위·포인트가 남아요.</span><span class="g3aLinks">'+opsL+'</span></div><div class="g3aBtns g3aB4"><button class="btn sm pri" data-a="login">로그인 / 가입</button><button class="btn sm" data-a="quest">퀘스트</button><button class="btn sm" data-a="shop">공통 상점</button><button class="btn sm" data-a="rank">순위</button></div>';
  else h='<div class="g3aTop"><span class="g3aWho"><b>'+(window.G3DECO?window.G3DECO.nameHTML(acc.name||me.username,acc.uid):esc(acc.name||me.username))+'</b>'+(me.level?'<span class="g3aLv">Lv'+me.level+'</span>':'')+(me.wins!=null?'<span class="dim"> · 통산 '+me.wins+'승</span>':'')+'</span><span class="g3aLinks">'+(me.admin?'<button class="g3aAdm" data-a="adm">관리'+(me.admN?' <span class="g3aDot">'+(me.admN>9?"9+":me.admN)+'</span>':'')+'</button><button class="g3aLink" data-a="wrap">결산</button>':'')+opsL+'<button class="g3aLink g3aOut" data-a="logout">로그아웃</button></span></div>'+
    '<div class="g3aBtns g3aB5"><button class="btn sm" data-a="quest">퀘스트'+(me.qleft?' <span class="g3aDot">'+me.qleft+'</span>':'')+'</button><button class="btn sm" data-a="fr">친구'+(me.frN?' <span class="g3aDot">'+(me.frN>9?"9+":me.frN)+'</span>':'')+'</button><button class="btn sm" data-a="my">마이페이지</button><button class="btn sm" data-a="shop">공통 상점</button><button class="btn sm" data-a="rank">순위</button></div>';
  acc=acc0;me=me0;
  if(box._h!==h){box._h=h;box.innerHTML=h;if(LD)snapSave();}
}
function click(e){
  var b=e.target.closest("[data-a]");if(!b) return;var a=b.dataset.a;
  if(!LD&&pre&&a!=="board"&&a!=="opn"&&a!=="logout"){say("계정 불러오는 중이에요. 잠시만요.");return;}
  if(window.G3PVLOCK&&a!=="logout"){say("미리보기가 열린 뒤에 쓸 수 있어요.");return;}
  if(a==="login") openLogin();
  else if(a==="logout") logout();
  else if(a==="quest") openQuest();
  else if(a==="my") openMy();
  else if(a==="fr") openFriends();
  else if(a==="rank") openRank();
  else if(a==="shop") openShop();
  else if(a==="use") openAdm("usage");
  else if(a==="adm") openAdm();
  else if(a==="board"){if(window.G3OPS)window.G3OPS.board();}
  else if(a==="opn"){if(window.G3OPS)window.G3OPS.opinion();}
  else if(a==="wrap") openWrapEarly();
}
/* ── 로그아웃 (12-18) ──
   이 기기에서만 끝내고(scope local), 서버 답이 어떻든 기기에 남은 로그인 정보를 지운 뒤 새로고침한다.
   전에는 '모든 기기 로그아웃'(global)이라 한 브라우저에서 로그아웃하면 다른 브라우저의 세션이 서버에서 사라졌고,
   그 브라우저에서 다시 로그아웃을 누르면 supabase-js 2.45 가 session_not_found 를 오류로만 돌려주고 기기 정보를 지우지 않아
   새로고침해도 로그인 상태로 남았다. 서버가 4초 안에 답하지 않아도 지우고 새로고침한다. */
var outGo=false;
function logout(){
  if(outGo) return;outGo=true;say("로그아웃하는 중이에요…");
  var done=false;
  function fin(){if(done)return;done=true;["yd-auth","yd-auth-code-verifier",SNAP].forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});location.reload();}
  setTimeout(fin,4000);
  N.sb().then(function(c){return c.auth.signOut({scope:"local"});}).then(fin,fin);
}
/* 다른 곳에서 세션이 끝났는데 이 기기에는 남아 로그인처럼 보이는 경우: 열 때 한 번 서버에 물어 보고,
   끝난 세션이면(getUser 가 기기 정보를 지워 줌) 알리고 새로고침해서 손님 화면으로 바꾼다. */
function aliveCheck(){
  N.sb().then(function(c){return c.auth.getUser();}).then(function(r){
    var e=r&&r.error;if(!e||e.name!=="AuthSessionMissingError"||outGo) return;outGo=true;
    try{localStorage.removeItem(SNAP);}catch(x){}
    say("다른 곳에서 로그아웃되어 이 기기도 로그아웃했어요.");
    setTimeout(function(){location.reload();},1500);
  },function(){});
}
/* ── 팝업 틀 ── */
function pop(title,body){
  if(!ov){ov=document.createElement("div");ov.id="g3a";ov.hidden=true;document.body.appendChild(ov);
    ov.addEventListener("click",function(e){if(e.target===ov||e.target.closest("[data-x]")){ov.hidden=true;FR.open=false;}});}
  FR.open=false;
  ov.innerHTML='<div class="panel wide g3aPop"><div class="g3aHead"><h1>'+esc(title)+'</h1><button class="btn sm ghost" data-x>닫기</button></div><div class="g3aBody">'+body+'</div></div>';
  ov.hidden=false;return ov.querySelector(".g3aBody");
}
function note(t){return '<p class="dim" style="padding:8px">'+t+'</p>';}

/* ── 로그인·가입: 라운지 요트 다이스와 같은 계정 ── */
function openLogin(){
  var b=pop("로그인 / 가입",'<p class="dim">라운지의 모든 게임이 같은 계정을 써요. 이메일 없이 아이디와 비밀번호로 가입해요. 비밀번호를 잊으면 스스로 찾을 수 없으니, 그럴 땐 운영자에게 바꿔 달라고 해 주세요.</p>'+
    '<label class="fld"><span>아이디</span><input id="g3aId" maxlength="16" autocomplete="username" autocapitalize="off"></label>'+
    '<label class="fld"><span>비밀번호</span><input id="g3aPw" type="password" autocomplete="current-password"></label>'+
    '<label class="fld"><span>별명</span><input id="g3aNk" maxlength="12" autocomplete="nickname" placeholder="새로 가입할 때만 써요"></label>'+
    '<p id="g3aMsg" class="dim"></p><div class="row"><button class="btn pri" id="g3aIn" style="flex:1">로그인</button><button class="btn" id="g3aUp" style="flex:1">새로 가입하기</button></div>');
  /* 가입 별명: 지금 쓰는 별명을 미리 넣어 둠. 라운지 첫 화면의 기본값 "손님"은 이미 쓰는 사람이 있어 가입이 막히므로 비워 둠 */
  var nk=o.nick?String(o.nick()||"").trim().slice(0,12):"";if(nk&&nk!=="손님")b.querySelector("#g3aNk").value=nk;
  b.querySelector("#g3aIn").onclick=function(){go(false);};b.querySelector("#g3aUp").onclick=function(){go(true);};
  b.querySelector("#g3aPw").addEventListener("keydown",function(e){if(e.key==="Enter")go(false);});
  setTimeout(function(){var i=document.getElementById("g3aId");if(i)i.focus();},30);
}
function errText(e){
  var m=String(e&&(e.message||e.msg)||e||"");
  if(/invalid login credentials/i.test(m))return "아이디나 비밀번호가 맞지 않아요.";
  if(/already registered|already exists/i.test(m))return "이미 있는 아이디예요. 다른 아이디를 써 주세요.";
  if(/password/i.test(m)&&/(least|short|weak|characters)/i.test(m))return "비밀번호는 6자 이상이어야 해요.";
  if(/rate limit|too many/i.test(m))return "시도가 너무 많아요. 잠시 후 다시 해 주세요.";
  if(/database error/i.test(m))return "가입하지 못했어요. 이미 있는 아이디일 수 있어요.";
  return "연결 문제로 실패했어요. 잠시 후 다시 해 주세요.";
}
function go(sign){
  if(busy) return;
  var msg=document.getElementById("g3aMsg"),id=document.getElementById("g3aId").value.trim().toLowerCase(),pw=document.getElementById("g3aPw").value;
  if(!/^[a-z0-9_]{3,16}$/.test(id)){msg.textContent="아이디는 영문 소문자, 숫자, _ 로 3~16자예요.";return;}
  if(pw.length<6){msg.textContent="비밀번호는 6자 이상이어야 해요.";return;}
  busy=true;msg.textContent=sign?"가입하는 중…":"로그인하는 중…";
  var nkI=document.getElementById("g3aNk"),nick=nkI?nkI.value.replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,12):(o.nick?String(o.nick()||"").slice(0,12):"");
  if(sign&&!nick){busy=false;msg.textContent="별명을 적어 주세요. 가입하면 이 별명으로 보여요.";if(nkI)nkI.focus();return;}
  if(sign&&nick.toLowerCase()===id){busy=false;msg.textContent="별명은 아이디와 다르게 정해 주세요. 별명은 모두에게 보여요.";if(nkI)nkI.focus();return;}
  N.sb().then(function(c){
    if(!sign) return c.auth.signInWithPassword({email:id+MAIL,password:pw});
    return Promise.all([rpc("nick_taken",{n:id}).then(null,function(){return false;}),nick?rpc("nick_taken",{n:nick}).then(null,function(){return false;}):false]).then(function(t){
      if(t[0]===true) throw new Error("이미 쓰이고 있는 아이디예요. 다른 아이디를 써 주세요.");
      if(t[1]===true){var ni=document.getElementById("g3aNk");if(ni){ni.focus();ni.select();}throw new Error("별명이 이미 사용 중이에요. 다른 별명을 적어 주세요.");}
      return c.auth.signUp({email:id+MAIL,password:pw,options:{data:{username:id,nick:nick||null}}});
    });
  }).then(function(r){
    if(r.error) throw r.error;if(!r.data||!r.data.session) throw new Error("x");
    if(sign&&nick){try{localStorage.setItem("g3-name",nick);}catch(e){}}
    msg.textContent=sign?"가입했어요!":"로그인했어요.";setTimeout(function(){location.reload();},400);
  }).catch(function(e){busy=false;msg.textContent=/아이디|별명/.test(e&&e.message||"")?e.message:errText(e);});
}

/* ── 퀘스트: 서버가 정한 오늘·이번 주 퀘스트 ── */
function qRow(q){
  var cur=Math.min(+q.cur||0,q.goal),done=cur>=q.goal,here=URL_[q.grp]&&o.game===q.grp,go=URL_[q.grp]&&!here&&!done&&QGO[q.grp]?' <a href="'+URL_[q.grp]+'">'+QGO[q.grp]+' →</a>':"";
  var btn=q.claimed?"<span class='dim'>받음 ✓</span>":!acc?"":done?'<button class="btn sm pri" data-qc="'+esc(q.id)+'">받기</button>':'<span class="dim">'+cur+' / '+q.goal+'</span>';
  return '<li class="'+(q.claimed?"got":done?"done":"")+'"><div class="qn"><b>'+esc(q.name)+'</b>'+go+'<small>'+esc(q.descr)+'</small></div><div class="qr"><b>+'+(+q.pts)+'P</b>'+btn+'</div><div class="qb"><i style="width:'+Math.round(cur/q.goal*100)+'%"></i></div></li>';
}
function openQuest(){
  var b=pop("퀘스트",note("불러오는 중…"));
  if(NODB){b.innerHTML=note("서버를 쓰지 않는 시험 주소예요.");return;}
  rpc("quests").then(function(d){
    if(!d||!Array.isArray(d.list)||!d.list.length){b.innerHTML=note("지금은 퀘스트가 없어요.");return;}
    var day=d.list.filter(function(q){return q.scope==="d";}),wk=d.list.filter(function(q){return q.scope==="w";});
    var can=acc?d.list.filter(function(q){return !q.claimed&&(+q.cur||0)>=q.goal;}):[],canP=can.reduce(function(s,q){return s+(+q.pts||0);},0);
    me.qleft=can.length;paint();
    b.innerHTML=(can.length>1?'<div class="g3aQall"><span>받을 보상 <b>'+can.length+'개</b> · +'+canP+'P</span><button class="btn sm pri" data-qall>모두 받기</button></div>':'')+
      '<div class="g3aQh"><b>오늘의 퀘스트</b><small class="dim">매일 0시에 바뀌어요</small></div><ul class="g3aQ">'+day.map(qRow).join("")+'</ul>'+
      '<div class="g3aQh"><b>이번 주 퀘스트</b><small class="dim">월요일 0시에 바뀌어요</small></div><ul class="g3aQ">'+wk.map(qRow).join("")+'</ul>'+
      note(acc?"다 채운 퀘스트는 받기를 눌러야 포인트가 들어와요. 판이 끝난 뒤 조금 있다가 반영돼요.":"로그인하면 퀘스트를 채우고 포인트를 받을 수 있어요.");
    b.onclick=function(e){var t=e.target.closest("[data-qc]");if(e.target.closest("[data-qall]")){if(!busy)qAll(b,can);return;}if(!t||busy)return;busy=true;t.disabled=true;
      rpc("quest_claim",{p_id:t.dataset.qc}).then(function(r){busy=false;say(r&&r.ok?(r.dup?"이미 받은 퀘스트예요.":"퀘스트 완료! +"+r.pts+"P"):"아직 받을 수 없어요. 잠시 뒤에 다시 눌러 주세요.");openQuest();},function(){busy=false;say("아직 받을 수 없어요. 잠시 뒤에 다시 눌러 주세요.");openQuest();});};
  },function(){b.innerHTML=note("퀘스트를 불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}

/* 모두 받기: 다 채운 퀘스트를 기존 quest_claim 으로 하나씩 차례로 받는다(서버가 한 번만 주므로 두 번 눌러도 안전) */
function qAll(b,can){
  busy=true;b.querySelectorAll("[data-qc],[data-qall]").forEach(function(x){x.disabled=true;});
  var got=0,pts=0,bad=0,i=0;
  (function next(){
    if(i>=can.length){busy=false;
      say(got?(bad?"퀘스트 "+got+"개를 받았어요! +"+pts+"P · "+bad+"개는 잠시 뒤에 다시 받아 주세요.":"퀘스트 "+got+"개 완료! +"+pts+"P"):bad?"아직 받을 수 없어요. 잠시 뒤에 다시 눌러 주세요.":"이미 받은 퀘스트예요.");
      openQuest();return;}
    rpc("quest_claim",{p_id:can[i++].id}).then(function(r){if(r&&r.ok){if(!r.dup){got++;pts+=+r.pts||0;}}else bad++;next();},function(){bad++;next();});
  })();
}

/* ── 마이페이지: 전적 · 포인트 · 레벨 · 칭호 ── */
function ptsRows(pt){
  var n=function(x){return +x||0;},r=[["요트 대전",n(pt.games)+"판",n(pt.win_pts)],["원카드 대전",n(pt.oc_games)+"판",n(pt.oc_win_pts)]];
  if(pt.tg_games)r.push(["블랙잭·홀덤 대전",n(pt.tg_games)+"판",n(pt.tg_win_pts)]);
  if(pt.g3_games)r.push(["3D 게임 대전",n(pt.g3_games)+"판",n(pt.g3_win_pts)]);
  r.push(["매일 첫 판","",n(pt.daily_pts)],["봇전","",n(pt.bot_pts)+n(pt.oc_bot_pts)+n(pt.tg_bot_pts)+n(pt.g3_bot_pts)]);
  if(pt.rg_pts)r.push(["요트 로그라이크","",n(pt.rg_pts)]);if(pt.q_pts)r.push(["퀘스트","",n(pt.q_pts)]);if(pt.rk_pts)r.push(["순위 보상","",n(pt.rk_pts)]);
  if(pt.ach_pts)r.push(["업적","",n(pt.ach_pts)]);if(pt.att_days)r.push(["출석",pt.att_days+"일",n(pt.att_pts)]);if(pt.att_day_pts)r.push(["매일 출석","",n(pt.att_day_pts)]);if(pt.ls_pts)r.push(["주간·시즌 보상","",n(pt.ls_pts)]);if(pt.lv_pts)r.push(["레벨 보상","",n(pt.lv_pts)]);
  if(pt.spent)r.push(["상점에서 사용","",-pt.spent]);
  return '<table class="sheet"><tbody>'+r.map(function(x){return '<tr><td style="text-align:left">'+x[0]+(x[1]?' <small class="dim">'+x[1]+'</small>':'')+'</td><td class="num">'+(x[2]<0?"":"+")+x[2]+'P</td></tr>';}).join("")+'</tbody></table>';
}
/* ── 게임별 전적 (서버 game_record): 승 = 1등. 대전(사람끼리) + 봇전을 합쳐 판·승·승률. 항해는 승패가 없어 출항 수·최고 스테이지 ── */
var RECG=[["yacht","요트 다이스"],["onecard","원카드"],["darts","다트"],["bowling","볼링"],["golf","골프"],["pool","포켓볼"],["carom","3구·4구",1],["ludo","루도"],["yut","윷놀이"],["hockey","에어하키"],["tabletennis","탁구"],["freecell","프리셀"],["spider","스파이더"],["klondike","클론다이크"],["crossword","십자말풀이"],["mines","지뢰찾기 대전"],["omok","오목"],["alkkagi","알까기",1],["curling","컬링"],["quiz","퀴즈쇼"],["hills","눈썰매 배달"],["pinball","도깨비 야시장 핀볼"],["snowdef","눈고개 수비대"],["archery","바람 양궁"],["plane","다락방 비행기"],["board","털뭉치 보더즈"],["baseball","한방 야구"],["mage","견습 냥법사"],["raid","주사위 원정대"],["blackjack","블랙잭",1],["holdem","홀덤",1]];
function pct(w,n){return n?Math.round(w*100/n)+"%":"-";}
function recOf(gr,k){if(k==="raid"){var r=gr.raid||{};return {mg:+r.runs||0,mw:+r.wins||0,bg:0,bw:0};}var x=(gr.games||{})[k]||{};return {mg:+x.mg||0,mw:+x.mw||0,bg:+x.bg||0,bw:+x.bw||0};}
function recTot(gr){var w=0,n=0;RECG.forEach(function(g){var x=recOf(gr,g[0]);w+=x.mw+x.bw;n+=x.mg+x.bg;});return {w:w,n:n};}
function recTable(gr){
  var rows=RECG.map(function(g){var x=recOf(gr,g[0]),n=x.mg+x.bg,w=x.mw+x.bw;if(g[2]&&!n)return "";
    var sub=g[0]==="raid"?(n?"보스 토벌 "+w+"번":""):[x.mg?"대전 "+x.mw+"/"+x.mg:"",x.bg?"봇 "+x.bw+"/"+x.bg:""].filter(Boolean).join(" · ");
    return '<tr'+(n?'':' class="dim"')+'><td style="text-align:left">'+g[1]+(sub?'<br><small class="dim">'+sub+'</small>':'')+'</td><td class="num">'+n+'</td><td class="big">'+w+'</td><td class="num">'+pct(w,n)+'</td></tr>';}).join("");
  var rg=gr.rogue||{};
  rows+='<tr'+(+rg.runs?'':' class="dim"')+'><td style="text-align:left">요트 로그라이크 항해'+(+rg.runs?'<br><small class="dim">최고 '+(+rg.best)+'스테이지</small>':'')+'</td><td class="num">'+(+rg.runs||0)+'</td><td class="num">-</td><td class="num">-</td></tr>';
  return '<div class="g3aQh"><b>게임별 전적</b><small class="dim">승 = 1등 · 대전/봇은 승/판</small></div><table class="sheet g3aRec"><thead><tr><th style="text-align:left">게임</th><th>판</th><th>승</th><th>승률</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
/* ── 마이페이지 탭: 전적 · 업적 · 출석 · 설정(목소리·읽어 주기·오류 보내기·로그아웃). 예전 라운지 마이페이지에만 있던 것을 옮김 ── */
var MYT=[["rec","전적"],["ach","업적"],["att","출석"],["set","설정"]];
var TTSV={basic:{n:"기본",p:1,r:1},low:{n:"낮고 굵은 목소리",p:.6,r:.95,g:"m"},high:{n:"높고 맑은 목소리",p:1.45,r:1.05,g:"f"},fast:{n:"빠른 말투",p:1.05,r:1.45},slow:{n:"느긋한 말투",p:.95,r:.78},
  anchor:{n:"아나운서",p:1,r:1.12,g:"f"},kid:{n:"아이",p:1.9,r:1.15,g:"f"},grandpa:{n:"할아버지",p:.45,r:.8,g:"m"},robot:{n:"로봇",p:.1,r:1.05}};
var ACHG=[["yacht","요트 다이스"],["onecard","원카드"],["darts","다트"],["bowling","볼링"],["golf","골프"],["pool","포켓볼"],["carom","3구·4구"],["ludo","루도"],["yut","윷놀이"],["hockey","에어하키"],["tabletennis","탁구"],["freecell","프리셀"],["spider","스파이더"],["klondike","클론다이크"],["crossword","십자말풀이"],["mines","지뢰찾기 대전"],["omok","오목"],["alkkagi","알까기"],["curling","컬링"],["quiz","퀴즈쇼"],["hills","눈썰매 배달"],["pinball","도깨비 야시장 핀볼"],["snowdef","눈고개 수비대"],["archery","바람 양궁"],["plane","다락방 비행기"],["board","털뭉치 보더즈"],["baseball","한방 야구"],["mage","견습 냥법사"],["rogue","요트 로그라이크"],["raid","주사위 원정대"],["blackjack","블랙잭",1],["holdem","홀덤",1]];
var MY={ach:null};
function myTabs(b){
  var t=b.querySelector("[data-mytabs]");if(!t)return;
  t.onclick=function(e){var x=e.target.closest("[data-myt]");if(!x)return;var k=x.dataset.myt;
    t.querySelectorAll("[data-myt]").forEach(function(y){y.classList.toggle("on",y===x);});
    b.querySelectorAll("[data-myp]").forEach(function(p){p.hidden=p.dataset.myp!==k;});
    var p=b.querySelector('[data-myp="'+k+'"]');if(p&&!p._done){p._done=1;if(k==="ach")myAch(p);else if(k==="att")myAtt(p);else if(k==="set")mySet(p);}};
}
function dt(s){var d=new Date(s);return isNaN(d)?"":d.getFullYear()+"."+(d.getMonth()+1)+"."+d.getDate();}
function myAch(p){
  p.innerHTML=note("업적 불러오는 중…");
  N.sb().then(function(c){return Promise.all([c.from("achievements").select("id,game,name,descr,hidden,points,sort").order("sort"),c.from("user_achievements").select("ach_id,at").eq("user_id",acc.uid)]);}).then(function(r){
    if(r[0].error||r[1].error)throw 0;var all=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=x.at;});
    var tot=all.filter(function(a){return got[a.id];}).length;
    var h='<div class="g3aQh"><b>업적 '+tot+' / '+all.length+'</b><small class="dim">게임을 누르면 목록이 열려요</small></div>';
    ACHG.forEach(function(g){var L=all.filter(function(a){return a.game===g[0];});if(!L.length)return;var n=L.filter(function(a){return got[a.id];}).length;if(g[2]&&!n)return;   /* 1 = 닫은 게임: 받은 업적이 있을 때만 */
      h+='<details class="g3myA"><summary><b>'+g[1]+'</b><span class="g3myAn">'+n+' / '+L.length+'</span><i class="g3myAb"><i style="width:'+Math.round(n*100/L.length)+'%"></i></i></summary><ul class="g3myAL">'+L.map(function(a){var on=!!got[a.id],sec=a.hidden&&!on;
        return '<li class="'+(on?"on":"")+'"><span class="g3myAi" aria-hidden="true">'+(on?"🏆":sec?"❔":"🔒")+'</span><span class="g3myAt"><b>'+(sec?"???":esc(a.name))+'</b><small>'+(sec?"히든 업적 · 조건은 달성하면 공개돼요":esc(a.descr||""))+'</small></span><span class="g3myAp">'+(on?dt(got[a.id]):"+"+(+a.points||0)+"P")+'</span></li>';}).join("")+'</ul></details>';});
    p.innerHTML=h;
  }).catch(function(){p.innerHTML=note("업적을 불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}
var LS_ATT=5;   /* 매일 출석 포인트: 서버 _ls_cfg() 의 att 와 같게(g3-21) */
function attBonusAt(n){var m={3:30,7:70,15:150,30:300,50:400,100:800};return m[n]||(n>100&&n%50===0?400:0);}
function attNext(n){for(var x=n+1;x<n+60;x++)if(attBonusAt(x))return x;return 0;}
function myAtt(p){
  p.innerHTML=note("출석 기록 불러오는 중…");
  N.sb().then(function(c){return c.from("attendance").select("day",{count:"exact"}).eq("user_id",acc.uid).order("day",{ascending:false}).limit(62);}).then(function(r){
    if(r.error)throw 0;var days={};(r.data||[]).forEach(function(x){days[x.day]=1;});
    var n=r.count||Object.keys(days).length,today=kst(),Y=+today.slice(0,4),M=+today.slice(5,7),first=new Date(Date.UTC(Y,M-1,1)).getUTCDay(),len=new Date(Date.UTC(Y,M,0)).getUTCDate(),nx=attNext(n),cal="";
    for(var i=0;i<first;i++)cal+="<i></i>";
    for(var d=1;d<=len;d++){var k=Y+"-"+String(M).padStart(2,"0")+"-"+String(d).padStart(2,"0");cal+='<i class="'+(days[k]?"on":"")+(k===today?" td":"")+'">'+d+'</i>';}
    p.innerHTML='<div class="g3aQh"><b>누적 출석 '+n+'일</b>'+(nx?'<small class="dim">'+(nx-n)+'일 더 오면 +'+attBonusAt(nx)+'P 보너스</small>':'')+'</div>'+
      '<div class="g3myCal"><div class="g3myCm">'+M+'월</div>'+["일","월","화","수","목","금","토"].map(function(x){return '<em>'+x+'</em>';}).join("")+cal+'</div>'+
      '<div class="g3myMs">'+[3,7,15,30,50,100,150,200].map(function(x){return '<span class="'+(n>=x?"got":"")+'">'+x+'일<b>+'+attBonusAt(x)+'P</b></span>';}).join("")+'</div>'+
      note("로그인하고 들어오면 하루 한 번 자동으로 출석되고, 그날 +"+LS_ATT+"P를 받아요. 위의 보너스는 연속이 아니라 누적이라 빠진 날이 있어도 괜찮아요. 100일 뒤로는 50일마다 +400P예요.");
  }).catch(function(){p.innerHTML=note("출석 기록을 불러오지 못했어요.");});
}
function vSay(t,k){
  try{if(!("speechSynthesis" in window))return;var pr=TTSV[k]||TTSV.basic,u=new SpeechSynthesisUtterance(t),vs=speechSynthesis.getVoices().filter(function(x){return /^ko/i.test(x.lang);}),
    MALE=/injoon|hyunsu|minjun|bongjin|gookmin|jimin|male|남성|남자/i,m=vs.filter(function(x){return MALE.test(x.name);}),f=vs.filter(function(x){return !MALE.test(x.name);}),pool=pr.g==="m"&&m.length?m:pr.g==="f"&&f.length?f:vs;
    speechSynthesis.cancel();u.lang="ko-KR";u.pitch=pr.p;u.rate=pr.r;if(pool[0])u.voice=pool[0];speechSynthesis.speak(u);}catch(e){}
}
function mySet(p){
  var cur=TTSV[lsGet("yd-ttsv")]?lsGet("yd-ttsv"):"basic",tOn=lsGet("yd-chattts")!=="off",eo=lsGet("yd-errok");
  p.innerHTML='<div class="g3aQh"><b>내 목소리</b><small class="dim">방 채팅을 읽어 줄 때 다른 사람에게 이 목소리로 들려요</small></div>'+
    '<ul class="g3myV">'+Object.keys(TTSV).map(function(k){return '<li class="'+(k===cur?"on":"")+'"><label><input type="radio" name="g3ttsv" value="'+k+'"'+(k===cur?" checked":"")+'> '+TTSV[k].n+'</label><button class="btn sm ghost" data-vtry="'+k+'">듣기</button></li>';}).join("")+'</ul>'+
    '<label class="g3oChk"><input type="checkbox" data-tts'+(tOn?" checked":"")+'> 채팅을 소리 내어 읽어 주기 <small class="dim">(이 기기에서만, 소리가 켜져 있을 때)</small></label>'+
    ("speechSynthesis" in window?'':note("이 브라우저는 읽어 주기를 지원하지 않아요."))+
    '<div class="g3aQh"><b>오류 정보</b></div><label class="g3oChk"><input type="checkbox" data-errok'+(eo==="on"?" checked":"")+'> 오류가 나면 오류 정보를 익명으로 보내기 <small class="dim">(오류 내용·위치, 버전, 화면 크기, 브라우저 종류만. 계정·별명·채팅은 안 보내요)</small></label>'+
    '<div class="row" style="margin-top:6px"><button class="btn ghost" data-a2="logout" style="flex:1">로그아웃</button></div>';
  p.onchange=function(e){var t=e.target;
    if(t.name==="g3ttsv"){var v=t.value;lsSet("yd-ttsv",v);p.querySelectorAll(".g3myV li").forEach(function(li){li.classList.toggle("on",li.querySelector("input").value===v);});vSay("안녕하세요, 제 목소리예요.",v);
      rpc("set_tts_voice",{v:v}).then(null,function(){say("목소리를 저장하지 못했어요. 이 기기에서만 바뀌었어요.");});}
    else if(t.hasAttribute("data-tts")){lsSet("yd-chattts",t.checked?"on":"off");if(!t.checked)try{speechSynthesis.cancel();}catch(x){}say(t.checked?"채팅을 읽어 줘요.":"채팅을 읽어 주지 않아요.");}
    else if(t.hasAttribute("data-errok")){if(window.G3OPS)window.G3OPS.errOk(t.checked);else lsSet("yd-errok",t.checked?"on":"off");}
  };
}
function myClick(e,b){
  var v=e.target.closest("[data-vtry]");if(v){vSay("안녕하세요, 이 목소리로 읽어 줄게요.",v.dataset.vtry);return true;}
  if(e.target.closest('[data-a2="logout"]')){logout();return true;}
  return false;
}
function openMy(){
  var b=pop("마이페이지",note("불러오는 중…"));if(!acc){b.innerHTML=note("로그인하면 볼 수 있어요.");return;}
  Promise.all([rpc("profile_of",{uid:acc.uid}),rpc("my_points").then(null,function(){return null;}),rpc("my_level").then(null,function(){return null;}),
    N.sb().then(function(c){return Promise.all([c.from("owned").select("item_id").eq("user_id",acc.uid),c.from("items").select("id,name,sort,data").eq("kind","title").order("sort"),c.from("profiles").select("eq_title").eq("id",acc.uid).single()]);}).then(null,function(){return null;}),
    rpc("game_record",{uid:acc.uid}).then(null,function(){return null;})])
  .then(function(r){
    var d=r[0]||{},pt=r[1],lv=r[2]||{},t=r[3],gr=r[4],h='',T=gr&&recTot(gr);
    if(T)me.wins=T.w;
    h+='<div class="g3aStat"><div><b>'+(lv.level?"Lv "+lv.level:"-")+'</b><span>레벨</span></div>'+(T?'<div><b>'+T.w+'승</b><span>전체 '+T.n+'판<br>승률 '+pct(T.w,T.n)+'</span></div>':'<div><b>'+(+d.wins||0)+'승</b><span>요트 대전 '+(+d.games||0)+'판</span></div>')+'<div><b>'+(pt?pt.balance+"P":"-")+'</b><span>내 포인트</span></div></div>';
    if(gr) h+=recTable(gr);
    if(pt) h+='<details class="g3aDet"><summary>포인트 내역</summary>'+ptsRows(pt)+'</details>';
    if(t&&t[0]&&t[1]&&!t[1].error){
      var have={};(t[0].data||[]).forEach(function(x){have[x.item_id]=1;});var mine=(t[1].data||[]).filter(function(x){return have[x.id];}),cur=t[2]&&t[2].data&&t[2].data.eq_title||null;
      h+='<div class="g3aQh"><b>내 칭호 '+mine.length+'개</b><small class="dim">대표 칭호 하나만 다른 사람에게 보여요 · <a href="#" data-shop>공통 상점</a></small></div><div class="g3aTitles">'+
        '<button class="btn sm'+(cur?"":" pri")+'" data-ttl="">안 보이기</button>'+mine.map(function(x){return '<button class="btn sm'+(x.id===cur?" pri":"")+'" data-ttl="'+esc(x.id)+'">'+(window.G3DECO&&x.data&&x.data.t?window.G3DECO.titleOf(x.data):esc(x.name))+'</button>';}).join("")+'</div>';
    }
    h+='<div class="g3aQh"><b>내 별명</b><small class="dim">방과 순위에서 이 이름으로 보여요</small></div><div id="g3aNick" class="g3aNick"><div class="row"><input maxlength="10" value="'+esc(acc.name||"")+'"><button class="btn sm pri">바꾸기</button></div><small class="dim"></small></div>';
    b.innerHTML='<div class="g3mTabs" data-mytabs>'+MYT.map(function(t){return '<button class="btn sm'+(t[0]==="rec"?" on":"")+'" data-myt="'+t[0]+'">'+t[1]+'</button>';}).join("")+'</div>'+
      '<div class="g3myP" data-myp="rec">'+h+'</div><div class="g3myP" data-myp="ach" hidden></div><div class="g3myP" data-myp="att" hidden></div><div class="g3myP" data-myp="set" hidden></div>';
    nickEdit(b);myTabs(b);b.parentNode.classList.add("g3mPop");
    b.onclick=function(e){if(e.target.closest("[data-shop]")){e.preventDefault();openShop();return;}if(myClick(e,b))return;var x=e.target.closest("[data-ttl]");if(!x||busy)return;busy=true;
      rpc("equip_item",{slot:"title",item:x.dataset.ttl||null}).then(function(){busy=false;say(x.dataset.ttl?"대표 칭호를 바꿨어요.":"칭호를 숨겼어요.");if(window.G3DECO)window.G3DECO.refresh(acc.uid);openMy();},function(){busy=false;say("바꾸지 못했어요. 잠시 후 다시 해 주세요.");});};
  },function(){b.innerHTML=note("불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}

/* ── 공통 상점: 칭호·닉네임 효과·테마. 어느 게임에서든 쓰는 꾸미기라 게임 상점이 아니라 여기서 사고 끼웁니다.
   라운지 요트 다이스 상점과 같은 상품·서버 기능(items kind title·nick·theme, owned, my_points, buy_item, equip_item slot title|nick|theme).
   테마는 요트 다이스 화면의 배경 장면·색·배경음을 바꿉니다(profiles.eq_theme 를 요트가 읽음). ── */
var SH={kind:"title",items:null,owned:{},eq:{},pts:null,ask:null},SHK={title:"칭호",nick:"닉네임 효과",theme:"테마"},SHC={title:"eq_title",nick:"eq_nick",theme:"eq_theme"};
var TIER={common:"일반",rare:"고급",epic:"희귀",legend:"전설"};
function tierOf(it){var t=it.data&&it.data.tier;if(TIER[t])return t;var p=+it.price||0;return p>=250?"legend":p>=110?"epic":p>=50?"rare":"common";}
function openShop(){
  var b=pop("공통 상점",'<p class="dim" style="margin:0">칭호와 닉네임 효과는 모든 게임과 첫 화면, 친구 목록, 순위, 채팅에서 내 이름에 보여요. 테마는 게임 라운지 첫 화면과 모든 3D 게임의 하늘·바닥·주변 소품, 요트 다이스의 배경과 음악을 바꿔요(내 화면에서만). 게임마다 있는 상점에는 그 게임 꾸미기만 있어요.</p>'+
    '<div class="g3sPts" id="g3sPts"></div><div class="seg" id="g3sTabs">'+Object.keys(SHK).map(function(k){return '<button data-k="'+k+'"'+(SH.kind===k?' class="on"':'')+'>'+SHK[k]+'</button>';}).join("")+'</div><div id="g3sList" class="g3sGrid">'+note("불러오는 중…")+'</div>');
  b.onclick=shopClick;SH.ask=null;
  if(NODB){b.querySelector("#g3sList").innerHTML=note("서버를 쓰지 않는 시험 주소예요.");return;}
  N.sb().then(function(c){
    var j=[SH.items?null:c.from("items").select("id,kind,name,price,data,sort").in("kind",["title","nick","theme"]).order("sort")];
    if(acc)j.push(c.from("owned").select("item_id").eq("user_id",acc.uid),rpc("my_points").then(null,function(){return null;}),c.from("profiles").select("eq_nick,eq_title,eq_theme").eq("id",acc.uid).single());
    return Promise.all(j);
  }).then(function(r){
    if(r[0]){if(r[0].error)throw r[0].error;SH.items=r[0].data||[];}
    SH.owned={};SH.eq={};SH.pts=null;
    if(acc){((r[1]&&r[1].data)||[]).forEach(function(x){SH.owned[x.item_id]=1;});SH.pts=r[2];SH.eq=r[3]&&r[3].data||{};}
    shopDraw();
  }).catch(function(){var l=document.getElementById("g3sList");if(l)l.innerHTML=note("상점을 불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}
/* 테마 상품 미리보기: 작은 풍경(하늘 위·지평선·바닥·떠다니는 효과 색, theme3d.js 테마 색에서 뽑음) + "모든 게임 배경" */
var THSW={"sakura":["#9fd3ff","#fff3e6","#86c46f","#ffc2d8"],"winter":["#070d24","#3b5288","#2c3d6a","#ffffff"],"cave":["#05030c","#1d1238","#241d33","#7ef5e6"],"spring":["#6fb8ff","#f2f8e4","#8dcc6c","#ffffff"],"summer":["#2f97ff","#eaf8ff","#edd8a4","#ffffff"],"autumn":["#79abe0","#ffe6c0","#9a8a4c","#e8572a"],"halloween":["#0e0820","#552838","#2a2230","#ff9a2a"],"ocean":["#46679e","#ffe3c0","#c7b289","#ffffff"],"casino":["#160408","#621a1e","#5a0f1a","#ffd45a"],"deep":["#8ae6ff","#0b4a6e","#cdbf8c","#e6fbff"],"resort":["#28a4ff","#fff0d0","#f3e3b8","#ff6f91"],"steam":["#1c120a","#684420","#6a4a26","#d9d2c8"],"starobs":["#040920","#283a6e","#3a3f55","#ffffff"],"nova":["#04020c","#2e1048","#120a1e","#ff8ad8"],"noir":["#0a0508","#560e18","#1a0a0c","#d81e2c"],"galleon":["#3a8ee8","#eaf6ff","#6aa2c4","#ffffff"],"pirate":["#03050c","#203048","#141c2a","#ffd45a"],"blackhole":["#000000","#0a0812","#08060c","#ffb060"],"bigbang":["#14052a","#c86a6a","#1a0a2e","#ffd25a"],"volcano":["#0e0404","#8a2a0a","#1e1414","#ffb040"],"g3pub":["#120a05","#482c16","#28180c","#ffd08a"],"g3alley":["#060a1e","#363a6a","#1e2240","#fff2a0"],"g3hill":["#56b2ff","#eef8e6","#7cc062","#9ad86a"],"g3pool":["#050e0a","#183222","#1c3628","#ffe8b0"],"g3room":["#eed6b4","#fff2e0","#e6cfac","#fff6dc"],"g3rink":["#05020e","#200e3a","#0c0818","#ff4fd8"],"g3gym":["#d6c6a6","#f6ecd8","#dec698","#fff8e4"],"lavender":["#4a3488","#efeaf6","#9a86c8","#dcc8ff"],"mint":["#1a7a64","#e8f4ef","#6cbfa4","#9cebd6"],"coral":["#a8402e","#f8ece7","#d98a70","#ffc1aa"],"midnight":["#050a1a","#2c47bd","#24346e","#b9c8ff"],"mocha":["#3a2418","#f1ebe4","#a8835e","#ecc89a"]};
function thPv(id){var c=THSW[String(id||"").replace(/^th_/,"").replace(/_/g,"")];
  if(!c)return '<span style="display:inline-block;padding:3px 10px;border-radius:999px;border:1px solid currentColor;font-size:12px;opacity:.8">모든 게임 배경</span>';
  return '<span class="g3sTh" style="--a:'+c[0]+';--b:'+c[1]+';--g:'+c[2]+';--f:'+c[3]+'"><i>모든 게임 배경</i></span>';}
function shopDraw(){
  var L=document.getElementById("g3sList"),P=document.getElementById("g3sPts");if(!L)return;
  var D=window.G3DECO,bal=SH.pts?+SH.pts.balance||0:0,cur=SH.eq[SHC[SH.kind]]||null,nm=acc&&acc.name||(o.nick&&o.nick())||"닉네임";
  P.innerHTML=!acc?'<span class="dim">로그인하면 포인트로 사고 장착할 수 있어요.</span> <button class="btn sm pri" data-a2="login">로그인 / 가입</button>':SH.pts?'내 포인트 <b>'+bal+'P</b>':'<span class="dim">포인트를 불러오지 못했어요.</span>';
  Array.prototype.forEach.call(document.querySelectorAll("#g3sTabs [data-k]"),function(x){x.classList.toggle("on",x.dataset.k===SH.kind);});
  var list=(SH.items||[]).filter(function(it){return it.kind===SH.kind&&!(it.data&&it.data.ss&&!SH.owned[it.id]);});   /* 시즌 칭호는 받은 사람에게만 */
  if(!list.length){L.innerHTML=note("아직 상품이 없어요.");return;}
  L.innerHTML=list.map(function(it){
    var d=it.data||{},own=!!SH.owned[it.id],on=cur===it.id,lv=+d.lv||0,rg=+d.rg||0,ach=typeof d.ach==="string"&&d.ach,tr=tierOf(it),price=+it.price||0,btn,tag;
    var pv=SH.kind==="title"?(D?D.titleOf(d):esc(d.t||it.name)):SH.kind==="theme"?thPv(it.id):(D&&D.nickOf?D.nickOf(nm,d):esc(nm));
    if(own||on) btn=!acc?"":on?'<button class="btn sm" data-eq="">해제</button>':'<button class="btn sm pri" data-eq="'+esc(it.id)+'">장착</button>';
    else if(ach) btn='<button class="btn sm ghost" disabled>업적 보상</button>';
    else if(rg) btn='<button class="btn sm ghost" disabled>⚓ '+rg+'스테이지 돌파</button>';
    else if(lv&&lv<999) btn='<button class="btn sm ghost" disabled>레벨 '+lv+' 달성 시</button>';
    else if(!(price>0)) btn='<button class="btn sm ghost" disabled>특별 보상</button>';
    else if(!acc) btn='<button class="btn sm ghost" data-a2="login">로그인하고 사기</button>';
    else if(SH.ask===it.id) btn='<button class="btn sm pri" data-buy="'+esc(it.id)+'">'+price+'P로 살까요?</button>';
    else btn='<button class="btn sm" data-ask="'+esc(it.id)+'"'+(bal<price?' disabled':'')+'>'+(bal<price?(price-bal)+'P 부족':'사기')+'</button>';
    tag=own||on?"보유":ach?"업적":rg?"항해 보상":lv&&lv<999?"Lv "+lv:price>0?price+"P":"보상";
    return '<div class="g3sItem t-'+tr+(on?" on":"")+'"><span class="g3sTier">'+TIER[tr]+'</span><div class="g3sPv">'+pv+'</div><div class="g3sNm"><span>'+esc(it.name)+'</span><small>'+tag+'</small></div>'+btn+'</div>';
  }).join("");
}
function shopClick(e){
  var x=e.target.closest("[data-k],[data-a2],[data-ask],[data-buy],[data-eq]");if(!x||busy)return;
  if(x.dataset.k){SH.kind=x.dataset.k;SH.ask=null;shopDraw();return;}
  if(x.dataset.a2==="login"){openLogin();return;}
  if(x.dataset.ask){SH.ask=x.dataset.ask;shopDraw();return;}
  if(x.dataset.buy){var id=x.dataset.buy,it=(SH.items||[]).filter(function(i){return i.id===id;})[0];busy=true;x.disabled=true;
    rpc("buy_item",{item:id}).then(function(d){busy=false;SH.ask=null;SH.owned[id]=1;if(d&&d.balance!=null)SH.pts=d;say("'"+(it?it.name:"상품")+"'을(를) 샀어요! 장착을 눌러 써 보세요.");shopDraw();},
      function(er){busy=false;SH.ask=null;var m=String(er&&er.message||"");say(/enough/.test(m)?"포인트가 모자라요.":/owned/.test(m)?"이미 가지고 있어요.":"사지 못했어요. 잠시 후 다시 해 주세요.");openShop();});
    return;}
  if(x.dataset.eq!==undefined){var v=x.dataset.eq||null,k=SH.kind;busy=true;x.disabled=true;
    rpc("equip_item",{slot:k,item:v}).then(function(){busy=false;SH.eq[SHC[k]]=v;shopDraw();
      if(k==="theme"){try{window.dispatchEvent(new CustomEvent("g3theme",{detail:{key:v||""}}));}catch(e){}}   /* 3D 게임 테마 층(theme3d.js)이 바로 바꿈 */
      say(k==="theme"?(v?(THSW[String(v).replace(/^th_/,"").replace(/_/g,"")]||window.G3TH3D&&G3TH3D.has(v)?"테마를 바꿨어요. 라운지 첫 화면과 모든 게임 배경에서 보여요.":"테마를 바꿨어요. 요트 다이스 화면에서 보여요."):"테마를 껐어요."):v?(k==="title"?"칭호를 달았어요.":"닉네임 효과를 입혔어요."):(k==="title"?"칭호를 뗐어요.":"닉네임 효과를 껐어요."));
      if(window.G3DECO)window.G3DECO.refresh(acc.uid);
      try{if(FR.ch&&FR.ready)FR.ch.send({type:"broadcast",event:"look",payload:{uid:acc.uid}});}catch(er){}
    },function(){busy=false;say("바꾸지 못했어요. 잠시 후 다시 해 주세요.");shopDraw();});}
}
/* 게임 상점(#look) 위 줄에 공통 상점으로 가는 길(상점 아래쪽 높이는 그대로 둠) */
function shopLink(){
  var t=document.querySelector("#look .lkTop"),k=document.getElementById("lkBack");if(!t||t.querySelector(".g3sGo"))return;
  var a=document.createElement("button");a.type="button";a.className="g3sGo";a.innerHTML='<span class="g3sW">칭호·닉네임은 <b>공통 상점</b> →</span><span class="g3sN"><b>칭호·닉네임</b> →</span>';a.title="칭호·닉네임 효과는 공통 상점에서 사고 장착해요";
  a.onclick=function(){if(window.G3PVLOCK){say("미리보기가 열린 뒤에 쓸 수 있어요.");return;}openShop();};
  if(k&&k.parentNode===t)t.insertBefore(a,k);else t.appendChild(a);
}

/* ── 순위: 게임마다 1등 횟수 ── */
var RK={g:null,p:"week",m:null},RKM={week:"주간 랭킹",season:"시즌",game:"게임별"},PER={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
/* 라운지 전체 주간 랭킹·시즌은 lrank.js(처음 열 때 불러옴) */
function lrGo(f){if(window.G3LRANK){f(window.G3LRANK);return;}if(NODB)return;var s=document.getElementById("g3lrJs");
  if(!s){s=document.createElement("script");s.id="g3lrJs";s.src=BASE+"lrank.js?v="+VER;document.head.appendChild(s);}
  s.addEventListener("load",function(){if(window.G3LRANK)f(window.G3LRANK);});}
function openRank(){
  if(!RK.g) RK.g=GN[o.game]?o.game:"yacht";
  if(!RK.m) RK.m=GN[o.game]?"game":"week";
  var top='<div class="seg">'+Object.keys(RKM).map(function(m){return '<button data-m="'+m+'"'+(RK.m===m?' class="on"':'')+'>'+RKM[m]+'</button>';}).join("")+'</div>';
  if(RK.m!=="game"){
    var lb=pop("순위",top+'<div class="sheetwrap" id="g3aRk" style="margin-top:8px;min-height:120px">'+note("불러오는 중…")+'</div>');
    lb.onclick=function(e){var f=e.target.closest("[data-fadd],[data-facc]");if(f){f.disabled=true;var u=f.dataset.fadd||f.dataset.facc;(f.dataset.fadd?frRequest(u):frRespond(u,true)).then(function(){if(f.isConnected)f.outerHTML=addBtn(u);});return;}
      var x=e.target.closest("[data-m]");if(x){RK.m=x.dataset.m;openRank();}};
    var m=RK.m,el=lb.querySelector("#g3aRk");RK.re=null;
    if(NODB){el.innerHTML=note("서버를 쓰지 않는 시험 주소예요.");return;}
    lrGo(function(L){if(RK.m===m&&el.isConnected)RK.re=L.draw(el,m,{dn:dn,addBtn:addBtn,uid:acc&&acc.uid});});
    return;
  }
  var b=pop("순위",top+'<div class="g3aTabs" style="margin-top:8px">'+Object.keys(GN).map(function(g){return '<button class="btn sm'+(RK.g===g?" pri":"")+'" data-g="'+g+'">'+GN[g]+'</button>';}).join("")+'</div>'+
    '<div class="seg" style="margin-top:6px">'+Object.keys(PER).map(function(p){return '<button data-p="'+p+'"'+(RK.p===p?' class="on"':'')+'>'+PER[p]+'</button>';}).join("")+'</div><div class="sheetwrap" id="g3aRk" style="margin-top:8px;min-height:120px">'+note("불러오는 중…")+'</div>');
  b.onclick=function(e){var f=e.target.closest("[data-fadd],[data-facc]");if(f){f.disabled=true;var u=f.dataset.fadd||f.dataset.facc;(f.dataset.fadd?frRequest(u):frRespond(u,true)).then(function(){if(f.isConnected)f.outerHTML=addBtn(u);});return;}
    var x=e.target.closest("[data-g],[data-p],[data-m]");if(!x)return;if(x.dataset.m)RK.m=x.dataset.m;else if(x.dataset.g)RK.g=x.dataset.g;else RK.p=x.dataset.p;openRank();};
  var g=RK.g,p=RK.p,el=b.querySelector("#g3aRk");
  if(NODB){el.innerHTML=note("서버를 쓰지 않는 시험 주소예요.");return;}
  (g==="yacht"?rpc("leaderboard",{period:p}):g==="onecard"?rpc("oc_leaderboard",{period:p}):rpc("g3_rank_board",{p_game:g,p_period:p,p_friends:false})).then(function(a){var D=window.G3DECO;return D&&D.prep&&Array.isArray(a)?D.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}).then(function(a){
    if(RK.g!==g||RK.p!==p) return;
    if(!a||!a.length){el.innerHTML=note("아직 기록이 없어요. 로그인한 사람끼리 한 판(2명 이상)이 순위에 들어가요.");return;}
    RK.re=function(){if(el.isConnected&&RK.g===g&&RK.p===p)draw();};draw();
    function draw(){el.innerHTML='<table class="sheet"><thead><tr><th>#</th><th>이름</th><th>1등</th><th>판</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acc&&r.user_id===acc.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+dn(r.name,r.user_id)+(acc&&r.user_id!==acc.uid?' '+addBtn(r.user_id):'')+'</td><td class="big">'+(+r.wins)+'</td><td class="num">'+(+r.games)+'</td><td class="num">'+Number(r.avg_rank).toFixed(1)+'</td></tr>';}).join("")+'</tbody></table>';}
  },function(){if(RK.g===g)el.innerHTML=note("순위를 불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}

/* ── 시작: 계정 읽기, 출석 도장(하루 한 번, 서버가 날짜를 정함) ── */
function load(){
  if(NODB){paint();return;}
  N.account().then(function(a){
    acc=a;LD=true;
    if(!a){try{localStorage.removeItem(SNAP);}catch(e){}paint();return;}
    if(pre&&pre.uid===a.uid)Object.keys(pre.me).forEach(function(k){if(me[k]==null&&pre.me[k]!=null)me[k]=pre.me[k];});
    pre=null;paint();aliveCheck();
    frLoad();lcStart();
    Promise.all([
      N.sb().then(function(c){return c.auth.getSession();}).then(function(r){var u=r&&r.data&&r.data.session&&r.data.session.user;if(!u)return;me.username=u.user_metadata&&u.user_metadata.username||(u.email||"").split("@")[0];},function(){}),
      rpc("game_record",{uid:a.uid}).then(function(d){me.wins=recTot(d||{}).w;},function(){return rpc("profile_of",{uid:a.uid}).then(function(d){me.wins=d&&+d.wins||0;},function(){});}),
      rpc("my_level").then(function(d){me.level=d&&d.level||a.level||0;},function(){}),
      rpc("is_admin").then(function(d){me.admin=d===true;if(me.admin)return admCount();},function(){}),
      N.sb().then(function(c){return c.from("profiles").select("tts_voice").eq("id",a.uid).single();}).then(function(r){var v=r&&r.data&&r.data.tts_voice;if(v&&TTSV[v])lsSet("yd-ttsv",v);},function(){}),
      rpc("quests").then(function(d){me.qleft=d&&Array.isArray(d.list)?d.list.filter(function(q){return !q.claimed&&(+q.cur||0)>=q.goal;}).length:0;},function(){})
    ]).then(paint).then(nickWarn);
    attend();
  });
}
/* 별명이 로그인 아이디와 같은 사람에게 한 번만 알림(별명은 모두에게 보이므로) */
function nickWarn(){
  if(!acc||!me.username||String(acc.name||"").toLowerCase()!==String(me.username).toLowerCase()) return;
  var k="g3a-nkid-"+acc.uid;try{if(localStorage.getItem(k))return;localStorage.setItem(k,"1");}catch(e){return;}
  setTimeout(function(){say("별명이 로그인 아이디와 같아요. 마이페이지에서 별명을 바꾸는 것을 추천해요.");},2500);
}
var attKey=null;
function attend(){
  if(!acc||document.hidden) return;var k=acc.uid+":"+kst();if(attKey===k) return;attKey=k;
  rpc("attend").then(function(d){
    if(d&&(d.new||+d.day_pts>0)){var dp=+d.day_pts||0;say((dp?"출석 +"+dp+"P":"출석")+(d.bonus>0?" · 누적 "+d.days+"일 보너스 +"+d.bonus+"P":" · "+d.days+"일째"));}
    setTimeout(function(){lrGo(function(L){L.claim(say);});},d&&d.new?3500:0);   /* 지난 주·시즌 보상(출석 알림과 겹치지 않게 조금 뒤) */
  },function(){attKey=null;});
}
document.addEventListener("visibilitychange",function(){if(!document.hidden)setTimeout(attend,800);});

/* ── 친구: 라운지 요트 다이스와 같은 친구 기능(friend_list·friend_request·friend_respond·friend_remove·friend_memo).
   접속 상태는 라운지와 같은 "lounge" 실시간 채널로 서로 알립니다(옛 라운지 화면과도 서로 보임).
   친구 요청이 오면 그 채널로 바로 알림이 오고(freq), 놓친 요청은 30초마다 목록을 다시 읽어 알려 줍니다.
   난입하기·관전하기는 친구 목록에서만: 친구가 공개방에 있을 때만 그 방 코드를 알립니다(비공개방·혼자 하기는 안 알림). ── */
var GN2={yacht:"요트 다이스",onecard:"원카드",bowling:"볼링",golf:"골프",pool:"포켓볼",carom:"3구·4구",ludo:"루도",darts:"다트",yut:"윷놀이",hockey:"에어하키",tabletennis:"탁구",freecell:"프리셀",spider:"스파이더",klondike:"클론다이크",crossword:"십자말풀이",mines:"지뢰찾기 대전",omok:"오목",alkkagi:"알까기",curling:"컬링",quiz:"퀴즈쇼",hills:"눈썰매 배달",pinball:"도깨비 야시장 핀볼",snowdef:"눈고개 수비대",archery:"바람 양궁",board:"털뭉치 보더즈",baseball:"한방 야구",lounge:"게임 고르는 중",raid:"주사위 원정대",blackjack:"블랙잭",holdem:"홀덤",mage:"견습 냥법사",plane:"다락방 비행기"};
var G3G={yacht:1,onecard:1,bowling:1,golf:1,pool:1,carom:1,ludo:1,darts:1,yut:1,hockey:1,tabletennis:1,freecell:1,spider:1,klondike:1,crossword:1,mines:1,omok:1,alkkagi:1,curling:1,quiz:1,hills:1,pinball:1,snowdef:1,archery:1,board:1,baseball:1,blackjack:1,holdem:1,mage:1};
var LATE={yacht:"새 점수판으로 1라운드부터 시작해요.",freecell:"같은 판을 처음부터 시작해요.",spider:"같은 판을 처음부터 시작해요.",klondike:"같은 판을 처음부터 시작해요.",crossword:"남은 낱말부터 같이 풀어요.",mines:"같은 판을 처음부터 시작해요.",hills:"같은 코스를 처음부터 달려요.",pinball:"공 3개로 처음부터 쳐요.",archery:"같은 바람으로 첫 화살부터 쏴요."};   /* 판이 시작된 뒤에도 들어갈 수 있는 게임: 들어갈 때 보여 줄 안내 */
var MAXG={ludo:4,yut:4,hockey:2,tabletennis:2,freecell:8,spider:8,klondike:8,crossword:8,mines:8,omok:2,alkkagi:2,curling:4,quiz:20,hills:8,pinball:8,snowdef:1,archery:8,board:8,baseball:2,blackjack:4,holdem:4,mage:4};
var OLD_DIR={yacht:"/yacht-dice/",raid:"/raid/",onecard:"/onecard/",blackjack:"/blackjack/",holdem:"/holdem/"};
var FR={list:[],inc:[],out:{},loaded:0,away:false,ch:null,people:[],all:[],seen:{},first:true,last:"",open:false,ls:[],tm:0,mine:{}};
try{FR.away=localStorage.getItem("yd-away")==="1";}catch(e){}
var HNS=N.NS==="live"?"":N.NS;   /* 옛 라운지의 방 목록 구분과 같은 값(본 서버 "", 미리보기 "pv") */
function dn(n,u){return window.G3DECO&&isU(u)?window.G3DECO.nameHTML(n,u):esc(n);}   /* 칭호·닉네임 효과 */
function isU(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u);}
function frOk(){return acc&&!NODB&&N.MODE==="rt";}
function frLoad(){
  if(!frOk()) return Promise.resolve();
  return rpc("friend_list").then(function(d){
    if(!d) return;
    FR.list=Array.isArray(d.friends)?d.friends:[];FR.inc=Array.isArray(d.incoming)?d.incoming:[];
    FR.out={};(Array.isArray(d.outgoing)?d.outgoing:[]).forEach(function(u){FR.out[u]=1;});FR.loaded=Date.now();
    frNotify();
    me.frN=FR.inc.length;paint();if(FR.open)frRender();
  },function(){});
}
function frIs(u){return FR.list.some(function(f){return f.id===u;});}
/* 내가 지금 있는 곳 */
function where(){
  var r=N.cur,g=o.game,i={g:g,where:g==="lounge"?"로비":(GN2[g]||"")+" 대기실",r3:"",j3:0,w3:0,s3:"home"};
  if(r&&!r.closed&&r.G){
    var G=r.G,solo=r.solo||G.solo,ph=G.phase,n=(G.players||[]).length,mx=MAXG[g]||8;
    i.where=(GN2[g]||"")+(solo?" 혼자 하는 중":ph==="lobby"?" 방에서 기다리는 중":" 게임 중");
    i.s3=solo?"solo":!G.pub?"priv":ph==="lobby"?"lobby":"play";
    if(!solo&&G.pub&&r.code){i.r3=r.code;
      i.w3=1;                                    /* 공개방이면 대기 중이어도 관전 가능 */
      if(ph==="lobby") i.j3=n<mx?1:0;
      else{i.j3=LATE[g]&&ph==="play"&&n<mx?1:0;}}
  }else if(g!=="lounge") i.where=(GN2[g]||"")+" 첫 화면";
  i.where=i.where.slice(0,16);return i;
}
function myInfo(){var w=where();return {name:String(acc.name||"").slice(0,12),uid:acc.uid,where:w.where,g:w.g,away:FR.away,rc:"",ns:HNS,at:Date.now(),v3:1,r3:w.r3,j3:w.j3,w3:w.w3,s3:w.s3};}
function lcTrack(){
  if(!FR.ch||!FR.ready||!acc) return;var i=myInfo(),k=JSON.stringify([i.name,i.where,i.away,i.r3,i.j3,i.w3]);if(k===FR.last) return;FR.last=k;
  Promise.resolve(FR.ch.track(i)).then(function(r){if(r!=="ok"&&FR.last===k)FR.last="";},function(){if(FR.last===k)FR.last="";});
}
/* "lounge" 채널에 들어가기. 로그인하면 내 위치도 알리고(lcTrack), 손님은 듣기만 합니다(첫 화면 카드의 "게임 중" 표시용). */
function lcJoin(){
  if(NODB||N.MODE!=="rt"||FR.ch) return;
  FR.ch=true;
  N.sb().then(function(c){
    FR.ch=c.channel("lounge",{config:{presence:{key:N.cid()}}});
    FR.ch.on("presence",{event:"sync"},function(){
      var st=FR.ch.presenceState(),a=[],b=[];
      for(var k in st){var x=st[k]&&st[k][st[k].length-1];if(!x)continue;
        var p={cid:k,uid:isU(x.uid)?x.uid:null,name:String(x.name||"?").slice(0,12),where:typeof x.where==="string"?x.where.slice(0,16):"",g:typeof x.g==="string"?x.g.slice(0,12):"yacht",away:x.away===true,ns:typeof x.ns==="string"?x.ns:"",v3:x.v3===1,
        rc:typeof x.rc==="string"&&/^[A-Z0-9]{4}$/.test(x.rc)?x.rc:"",r3:typeof x.r3==="string"&&/^[A-Z0-9]{5}$/.test(x.r3)?x.r3:"",j3:x.j3===1,w3:x.w3===1,s3:typeof x.s3==="string"?x.s3.slice(0,6):"",ph:typeof x.ph==="string"?x.ph.slice(0,8):"",rg:typeof x.rg==="number"&&x.rg>=1&&x.rg<=9999&&Math.floor(x.rg)===x.rg?x.rg:0};
        b.push(p);if(p.uid)a.push(p);}
      FR.people=a;FR.all=b;if(FR.open)frRender();lsEmit();
    });
    FR.ch.on("broadcast",{event:"freq"},function(m){frOnSay("freq",m&&m.payload);});
    FR.ch.on("broadcast",{event:"fok"},function(m){frOnSay("fok",m&&m.payload);});
    FR.ch.on("broadcast",{event:"finv"},function(m){invOn(m&&m.payload);});
    FR.ch.on("broadcast",{event:"finva"},function(m){invAnsOn(m&&m.payload);});
    FR.ch.subscribe(function(s){if(s==="SUBSCRIBED"){FR.ready=true;FR.last="";lcTrack();}});
  },function(){FR.ch=null;});
}
function lcStart(){
  if(!frOk()||FR.tm) return;FR.tm=1;
  lcJoin();FR.last="";lcTrack();
  setInterval(function(){lcTrack();invBtnTick();},1000);
  setInterval(function(){if(!document.hidden&&Date.now()-FR.loaded>30000)frLoad();},10000);
  setInterval(function(){if(FR.open)frRender();},5000);
}
/* ── 지금 게임 중인 사람 수(첫 화면 게임 카드용). 친구가 아니어도, 손님이어도(옛 화면은 손님도 알림) 셉니다.
   카드 키: yacht·onecard·darts·bowling·golf·pool·carom·ludo·yut, 그리고 rogue(요트 로그라이크 혼자)·raid(주사위 원정대).
   play = 판을 하는 중(혼자·봇전 포함), wait = 방에서 시작을 기다리는 중. 같은 사람(계정, 없으면 기기)은 한 번만. ── */
function liveOf(x){
  var w=x.where||"",k,st=null;
  if(/로그라이크/.test(w)) return {k:"rogue",st:/(하는|플레이) 중$/.test(w)?"play":null};
  if(x.g==="raid") k="raid";else if(G3G[x.g]) k=x.g;else return null;
  if(x.v3) st=x.s3==="play"||x.s3==="solo"?"play":x.s3==="lobby"?"wait":x.s3==="priv"?(/게임 중$/.test(w)?"play":/기다리는 중$/.test(w)?"wait":null):null;
  else st=/(하는 중|게임 중|봇전 중)$/.test(w)?"play":null;
  return st?{k:k,st:st}:null;
}
function liveCount(){
  var r={},seen={};
  FR.all.forEach(function(x){var v=liveOf(x);if(!v)return;
    var id=v.k+"|"+(x.uid||x.cid),c=r[v.k]||(r[v.k]={play:0,wait:0,names:[]});
    if(seen[id]){if(seen[id]==="wait"&&v.st==="play"){seen[id]="play";c.wait--;c.play++;}return;}
    seen[id]=v.st;c[v.st]++;if(x.uid&&c.names.indexOf(x.name)<0)c.names.push(x.name);});
  return r;
}
function lsEmit(){if(!FR.ls.length)return;var r=liveCount();FR.ls.forEach(function(f){try{f(r);}catch(e){}});}
function frSay(ev,to){try{if(FR.ch)FR.ch.send({type:"broadcast",event:ev,payload:{to:to,from:acc.uid,name:acc.name||""}});}catch(e){}}
function frOnSay(ev,p){
  if(!p||!acc||p.to!==acc.uid||!isU(p.from)) return;
  frLoad().then(function(){
    if(ev==="freq"){var r=FR.inc.filter(function(x){return x.id===p.from;})[0];if(r)frPopup(r);}
  });
}
function frStatus(u){
  var here=FR.people.filter(function(x){return x.uid===u;});
  if(!here.length) return {k:"off",t:"오프라인"};
  var on=here.filter(function(x){return !x.away;});
  if(!on.length) return {k:"away",t:"자리비움"};
  var x=on.filter(function(y){return y.r3||y.rc;})[0]||on.filter(function(y){return y.rg;})[0]||on[0];
  return {k:"on",t:x.where&&x.where!=="로비"?x.where:x.v3?"온라인":"라운지 "+(GN2[x.g]||"요트 다이스"),x:x};
}
/* 난입·관전을 못 하는 이유(없으면 "") */
function frWhy(s,x){
  if(s.k==="off") return "";
  if(s.k==="away") return "자리비움 중이에요.";
  if(!x) return "";
  if(x.rc&&!x.v3) return "";
  if(!x.v3&&x.rg) return x.ns!==HNS?(HNS?"본 서버에서 하고 있어요.":"미리보기에서 하고 있어요."):"혼자 하는 항해라 난입은 안 되고 관전만 돼요.";
  if(!x.v3) return /로그라이크/.test(x.where)?"항해 준비 중이에요. 출항하면 관전할 수 있어요.":x.g==="raid"?"아직 원정대 방에 들어가지 않았어요.":"예전 2D 화면에 있어요.";
  if(x.ns!==HNS) return HNS?"본 서버에서 하고 있어요.":"미리보기에서 하고 있어요.";
  if(!G3G[x.g]) return "게임 고르는 화면에 있어요.";
  if(x.s3==="solo") return "혼자(봇전) 하는 중이라 볼 수 없어요.";
  if(x.s3==="priv") return "비공개 방이라 들어갈 수 없어요.";
  if(!x.r3) return "아직 방에 들어가지 않았어요.";
  if(N.cur&&!N.cur.closed&&N.cur.code===x.r3) return "같은 방에 있어요.";
  return "";
}
function frRequest(u){
  if(!acc){say("로그인하면 친구를 추가할 수 있어요.");return Promise.resolve();}
  return rpc("friend_request",{target:u}).then(function(d){
    if(d==="friends"){FR.mine[u]=1;say("서로 요청해서 바로 친구가 됐어요!");frSay("fok",u);}
    else if(d==="already") say("이미 친구예요.");
    else{say("친구 요청을 보냈어요.");frSay("freq",u);}
    return frLoad();
  },function(e){var m=String(e&&e.message||"");say(/too many/.test(m)?"친구 요청을 너무 많이 보냈어요. 잠시 후 다시 해 주세요.":/full/.test(m)?"친구는 200명까지 둘 수 있어요.":/banned/.test(m)?"이용이 제한된 상태예요.":"친구 요청을 보내지 못했어요.");});
}
function frRespond(u,ok){
  return rpc("friend_respond",{other:u,accept:ok}).then(function(d){
    if(ok&&d==="friends"){FR.mine[u]=1;say("친구가 됐어요!");frSay("fok",u);}else if(!ok) say("요청을 거절했어요.");
    return frLoad();
  },function(){say("처리하지 못했어요. 잠시 후 다시 해 주세요.");});
}
/* 친구 알림: 화면 위에 조용히(번쩍이지 않음) 8초, 그 뒤에도 친구 목록에 남아요.
   이 기기에 알린 요청·친구를 적어 두고(g3-frseen, 계정별) 다음에 들어왔을 때
   - 자리에 없을 때 온 친구 요청: 하나면 수락·거절, 여럿이면 "N개 와 있어요"
   - 자리에 없을 때 상대가 내 요청을 받아 준 것: "OO님과 친구가 됐어요"(내가 수락한 건 빼고) */
function fPop(html,btns,act){
  var old=document.getElementById("g3fPop");if(old)old.remove();
  var d=document.createElement("div");d.id="g3fPop";d.setAttribute("role","alert");
  d.innerHTML='<span>'+html+'</span>'+btns;
  d.addEventListener("click",function(e){var b=e.target.closest("[data-y]");if(!b)return;d.remove();act(b.dataset.y);});
  document.body.appendChild(d);
  setTimeout(function(){if(d.isConnected){d.classList.add("out");setTimeout(function(){d.remove();},600);}},8000);
}
function frPopup(r){
  if(!r||FR.seen[r.id]) return;FR.seen[r.id]=1;
  fPop('<b>'+esc(r.name||"누군가")+'</b>님이 친구 추가를 요청했어요','<button class="btn sm pri" data-y="1">수락</button><button class="btn sm ghost" data-y="0">거절</button>',
    function(y){frRespond(r.id,y==="1");});
}
function frSeenRd(){try{var x=JSON.parse(localStorage.getItem("g3-frseen")||"null");return x&&x.u===acc.uid&&Array.isArray(x.inc)&&Array.isArray(x.fr)?x:null;}catch(e){return null;}}
function frNotify(){
  var st=frSeenRd(),pop=false;
  if(FR.first){
    FR.first=false;
    var n=FR.inc.filter(function(r){return !(st&&st.inc.indexOf(r.id)>=0);});
    FR.inc.forEach(function(r){if(st&&st.inc.indexOf(r.id)>=0)FR.seen[r.id]=1;});
    if(n.length===1){frPopup(n[0]);pop=true;}
    else if(n.length>1){n.forEach(function(r){FR.seen[r.id]=1;});pop=true;
      fPop('친구 요청이 <b>'+n.length+'개</b> 와 있어요','<button class="btn sm pri" data-y="1">보기</button>',function(){openFriends();});}
  }else FR.inc.forEach(function(r){if(!FR.seen[r.id]){frPopup(r);pop=true;}});
  /* 새로 친구가 된 사람(이 기기에 적어 둔 목록이 있을 때만, 내가 수락·요청해서 된 건 빼고) */
  if(st){
    var nf=FR.list.filter(function(f){return f&&isU(f.id)&&st.fr.indexOf(f.id)<0&&!FR.mine[f.id];});
    if(nf.length){
      var nm='<b>'+esc(String(nf[0].name||"누군가").slice(0,12))+'</b>님'+(nf.length>1?" 외 "+(nf.length-1)+"명":"");
      if(pop) say(String(nf[0].name||"누군가").slice(0,12)+"님"+(nf.length>1?" 외 "+(nf.length-1)+"명":"")+"과 친구가 됐어요!");
      else fPop(nm+'과 친구가 됐어요','<button class="btn sm" data-y="1">친구 목록</button>',function(){openFriends();});
    }
  }
  try{localStorage.setItem("g3-frseen",JSON.stringify({u:acc.uid,inc:FR.inc.map(function(r){return r.id;}).slice(0,200),fr:FR.list.map(function(f){return f.id;}).slice(0,300)}));}catch(e){}
}
/* 친구 추가 버튼(순위·같은 방·접속 중 목록에서) */
function addBtn(u){
  if(!acc||!isU(u)||u===acc.uid) return "";
  if(frIs(u)) return '<span class="g3fTag">친구</span>';
  if(FR.out[u]) return '<span class="g3fTag">요청 보냄</span>';
  if(FR.inc.some(function(r){return r.id===u;})) return '<button class="btn sm" data-facc="'+u+'">요청 수락</button>';
  return '<button class="btn sm" data-fadd="'+u+'">친구 추가</button>';
}
function frRender(){
  var b=document.querySelector("#g3a .g3fBody");if(!b||ov.hidden){FR.open=false;return;}
  if(!acc){b.innerHTML=note("로그인하면 친구를 추가하고 접속 상태를 볼 수 있어요.");return;}
  var h='',order={on:0,away:1,off:2};
  if(FR.inc.length) h+='<div class="g3aQh"><b>받은 친구 요청</b></div><ul class="g3fL">'+FR.inc.map(function(r){return '<li><span class="g3fN"><b>'+dn(r.name||"?",r.id)+'</b></span><span class="g3fB"><button class="btn sm pri" data-facc="'+r.id+'">수락</button><button class="btn sm ghost" data-fdec="'+r.id+'">거절</button></span></li>';}).join("")+'</ul>';
  var now=Date.now(),ir=invRoom(),iwm=ir?invWhyMe():"";INV.got=INV.got.filter(function(x){return now-x.t<INV_KEEP;});
  if(INV.got.length) h+='<div class="g3aQh"><b>받은 초대</b></div><ul class="g3fL">'+INV.got.map(function(it){var m=Math.floor((now-it.t)/60000);return '<li><span class="g3fN"><b>'+dn(it.name,it.from)+'</b>'+(it.memo?'<em class="g3fMemo">'+esc(it.memo)+'</em>':'')+'<small>'+esc(GN2[it.g]||"")+' 방 · '+(m<1?"방금":m+"분 전")+'</small></span><span class="g3fB"><button class="btn sm pri" data-igo="'+it.from+'">들어가기</button><button class="btn sm ghost" data-ino="'+it.from+'">지우기</button></span></li>';}).join("")+'</ul>';
  if(ir) h+='<p class="g3iTip'+(iwm?' no':'')+'">'+esc(iwm||("지금 "+(GN2[o.game]||"")+" 방("+ir.code+")에 있어요. 온라인인 친구 옆 '초대하기'를 누르면 이 방으로 불러요."))+'</p>';
  var fl=FR.list.map(function(f){return {f:f,s:frStatus(f.id)};}).sort(function(a,c){return order[a.s.k]-order[c.s.k]||String(a.f.name).localeCompare(String(c.f.name),"ko");});
  h+='<div class="g3aQh"><b>친구 '+FR.list.length+'명</b><label class="g3fAway"><input type="checkbox" id="g3fAway"'+(FR.away?" checked":"")+'> 나를 자리비움으로 보이기</label></div>';
  if(!fl.length) h+=note("아직 친구가 없어요. 아래 '지금 접속 중' 목록이나 순위에서 친구 추가를 누를 수 있어요.");
  else h+='<ul class="g3fL">'+fl.map(function(z){
    var f=z.f,s=z.s,x=s.x,btn="",why=frWhy(s,x);
    /* 난입하기·관전하기는 늘 보이고, 못 누를 때는 흐리게 + 이유를 이름 아래에 */
    if(ir){   /* 내가 방에 있으면: 난입·관전 대신 초대하기 */
      var iw=invWhy(f.id),sent=INV.sent[f.id]&&now-INV.sent[f.id]<INV_GAP;
      btn+='<button class="btn sm'+(iw?'':' pri')+'" data-finv="'+f.id+'"'+(iw?' disabled title="'+esc(iw)+'"':' title="이 방으로 불러요"')+'>'+(sent?"초대 보냄":"초대하기")+'</button>';
      why=iwm||s.k!=="on"||sent?"":iw;
    }
    else if(x&&!x.v3&&x.rg&&!x.rc){   /* 요트 로그라이크(혼자 항해): 관전만 */
      var okw=x.ns===HNS&&s.k==="on";
      btn+='<button class="btn sm" data-fgo="'+f.id+'" data-k="j" disabled>난입하기</button><button class="btn sm" data-fgo="'+f.id+'" data-k="rg"'+(okw?' title="친구의 항해를 지켜봐요"':' disabled')+'>관전하기</button>';
    }
    else if(x&&x.rc&&!x.v3&&HNS===""&&OLD_DIR[x.g]) btn+=(x.ph&&x.ph!=="lobby"&&x.g!=="yacht")?'<button class="btn sm" data-fgo="'+f.id+'" data-k="o" title="이미 게임이 시작된 방이라 관전으로 들어가요">관전하기</button>':'<button class="btn sm pri" data-fgo="'+f.id+'" data-k="o" title="친구가 있는 라운지 방으로 가요">같이 하기</button>';
    else{
      var ok=!why&&x;
      btn+='<button class="btn sm'+(ok&&x.j3?' pri':'')+'" data-fgo="'+f.id+'" data-k="j"'+(ok&&x.j3?' title="친구가 있는 방으로 들어가요"':' disabled')+'>난입하기</button>';
      btn+='<button class="btn sm" data-fgo="'+f.id+'" data-k="w"'+(ok&&x.w3?' title="자리에 앉지 않고 판을 지켜봐요"':' disabled')+'>관전하기</button>';
      if(!why&&x&&!x.w3) why="지금은 관전할 수 있는 공개방에 없어요.";
      else if(!why&&x&&!x.j3) why="게임 중이라 지금은 관전만 돼요.";
    }
    return '<li><i class="g3fDot '+s.k+'"></i><span class="g3fN"><b>'+dn(f.name||"?",f.id)+'</b>'+(f.memo?'<em class="g3fMemo">'+esc(f.memo)+'</em>':'')+'<small class="'+s.k+'">'+esc(s.t)+'</small>'+(why?'<small class="g3fWhy">'+esc(why)+'</small>':'')+'</span>'+
      '<span class="g3fB">'+btn+'<button class="btn sm ghost" data-fmemo="'+f.id+'" title="나만 보이는 별명을 붙여요">별명</button><button class="btn sm ghost" data-fdel="'+f.id+'" title="친구 지우기" aria-label="친구 지우기">✕</button></span></li>';
  }).join("")+'</ul>';
  /* 친구 추가: 같은 방 사람, 지금 접속 중인 사람 */
  var seen={},cand=[];seen[acc.uid]=1;
  var r=N.cur;if(r&&!r.closed&&r.G)(r.G.players||[]).forEach(function(p){if(isU(p.u)&&!seen[p.u]){seen[p.u]=1;cand.push({u:p.u,name:p.name,w:"같은 방"});}});
  FR.people.forEach(function(p){if(p.ns===HNS&&!seen[p.uid]){seen[p.uid]=1;cand.push({u:p.uid,name:p.name,w:p.where&&p.where!=="로비"?p.where:"라운지"});}});
  cand=cand.filter(function(c){return !frIs(c.u);});
  h+='<div class="g3aQh"><b>지금 접속 중</b><small class="dim">로그인한 사람만 보여요</small></div>'+(cand.length?'<ul class="g3fL">'+cand.slice(0,30).map(function(c){return '<li><span class="g3fN"><b>'+dn(c.name,c.u)+'</b><small>'+esc(c.w)+'</small></span><span class="g3fB">'+addBtn(c.u)+'</span></li>';}).join("")+'</ul>':note("지금은 친구 추가할 사람이 없어요."));
  if(b._h!==h){b._h=h;b.innerHTML=h;}
}
function openFriends(){
  var b=pop("친구",'<div class="g3fBody">'+note("불러오는 중…")+'</div>');FR.open=true;
  b.onclick=function(e){
    var t=e.target.closest("button");if(!t||t.disabled) return;
    if(t.dataset.facc){t.disabled=true;frRespond(t.dataset.facc,true);}
    else if(t.dataset.fdec){t.disabled=true;frRespond(t.dataset.fdec,false);}
    else if(t.dataset.fadd){t.disabled=true;frRequest(t.dataset.fadd).then(frRender);}
    else if(t.dataset.fgo) frGo(t.dataset.fgo,t.dataset.k);
    else if(t.dataset.finv){invSend(t.dataset.finv);frRender();}
    else if(t.dataset.igo||t.dataset.ino){var it=INV.got.filter(function(x){return x.from===(t.dataset.igo||t.dataset.ino);})[0];if(!it)return;if(t.dataset.igo)invGo(it);else{invAns(it,0);invDrop(it);}}
    else if(t.dataset.fmemo) frMemoEdit(t);
    else if(t.dataset.fdel) frDel(t);
  };
  b.onchange=function(e){if(e.target.id==="g3fAway"){FR.away=e.target.checked;try{localStorage.setItem("yd-away",FR.away?"1":"");}catch(x){}lcTrack();say(FR.away?"친구들에게 자리비움으로 보여요.":"친구들에게 다시 온라인으로 보여요.");}};
  frRender();frLoad();
}
/* 별명(나만 보임, 10자): 목록 안에서 바로 고쳐요(창이 뜨지 않음) */
function frMemoEdit(t){
  var li=t.closest("li"),u=t.dataset.fmemo,f=FR.list.filter(function(x){return x.id===u;})[0];if(!li||!f) return;
  var row=document.createElement("div");row.className="g3fEdit";
  row.innerHTML='<input maxlength="10" placeholder="나만 보이는 별명 (10자)"><button class="btn sm pri">저장</button><button class="btn sm ghost">취소</button>';
  li.appendChild(row);var inp=row.querySelector("input");inp.value=f.memo||"";inp.focus();
  var bs=row.querySelectorAll("button");FR.open=false;
  function done(){row.remove();FR.open=true;document.querySelector("#g3a .g3fBody")._h="";frRender();}
  bs[1].onclick=function(e){e.stopPropagation();done();};
  function save(){var v=inp.value.trim().slice(0,10);rpc("friend_memo",{other:u,m:v}).then(function(){f.memo=v;say(v?"별명을 붙였어요.":"별명을 지웠어요.");done();},function(){say("별명을 저장하지 못했어요.");});}
  bs[0].onclick=function(e){e.stopPropagation();save();};
  inp.addEventListener("keydown",function(e){if(e.key==="Enter")save();else if(e.key==="Escape")done();});
}
function frDel(t){
  if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="지우기?";t.classList.remove("ghost");setTimeout(function(){if(t.isConnected){t.dataset.sure="";t.textContent="✕";t.classList.add("ghost");}},3000);return;}
  t.disabled=true;rpc("friend_remove",{other:t.dataset.fdel}).then(function(){say("친구에서 지웠어요.");frLoad();},function(){say("지우지 못했어요.");});
}
function frGo(u,k){
  var s=frStatus(u),x=s.x;
  if(k==="rg"&&x&&x.rg&&x.cid){location.href=(HNS?"/pv-b0a5f59c3d41":"")+"/yacht-dice/?rg=1&rgw="+encodeURIComponent(x.cid)+"&rgn="+encodeURIComponent(x.name||"");return;}
  if(!x||(!x.r3&&!x.rc)){say("친구가 지금은 들어갈 수 있는 공개방에 없어요.");frRender();return;}
  var r=N.cur;if(r&&!r.closed&&r.G){say("지금 있는 방에서 나간 뒤에 눌러 주세요.");return;}
  if(k==="o"){location.href=OLD_DIR[x.g]+"?fj=1#"+x.rc;return;}
  if(k==="j"&&!x.j3||k==="w"&&!x.w3){say("방 상태가 바뀌었어요. 다시 눌러 주세요.");frRender();return;}
  var q=[];if(k==="j")q.push("fj=1");if(k==="w")q.push("w=1");
  ["t","hubns","net","debug"].forEach(function(n){var v=N.Q.get(n);if(v!==null&&/^[0-9a-zA-Z]{0,64}$/.test(v))q.push(n+(v?"="+v:""));});   /* 미리보기 열쇠·시험용 설정만 이어 감 */
  var url="../"+x.g+"/"+(q.length?"?"+q.join("&"):""),here=location.pathname.replace(/index\.html$/,"")+location.search;
  if(k==="j"&&LATE[x.g]&&x.s3==="play") say(LATE[x.g]);
  var a=document.createElement("a");a.href=url;
  if(a.pathname+a.search===here){location.hash=x.r3;location.reload();}else location.href=url+"#"+x.r3;
}

/* ── 방 초대: 방을 만든 사람(방장)이 온라인인 친구에게 "이 방으로 와" 알림을 보냅니다.
   서버 표 없이 친구 기능과 같은 "lounge" 실시간 채널로 보냅니다(finv = 초대, finva = 받은 사람의 답).
   보내기: 방장 + 대기실 + 빈자리 + 친구가 온라인(자리비움 아님)·새 화면·같은 서버일 때만. 같은 친구에게 30초에 한 번, 모두 합쳐 1분에 6번까지.
   받기: 내 친구 목록에 있는 사람이 보낸 것만, 같은 서버(ns)·아는 게임·코드 모양이 맞을 때만, 보낸 사람마다 20초에 한 번만 띄움.
   띄운 초대는 화면 위에 12초, 그 뒤 친구 창 '받은 초대'에 3분 남아요. 비공개 방도 초대받은 사람은 코드로 들어갈 수 있어요. ── */
var INV={sent:{},log:[],got:[],last:{},btn:null};
var INV_GAP=30000,INV_KEEP=180000;
function invRoom(){var r=N.cur;return r&&!r.closed&&r.G&&!r.solo&&!r.G.solo&&r.code&&G3G[o.game]?r:null;}
/* 내 쪽에서 지금 초대를 못 보내는 이유(없으면 "") */
function invWhyMe(){
  if(!acc) return "로그인하면 친구를 초대할 수 있어요.";
  var r=invRoom();
  if(!r) return "방을 만든 뒤에 초대할 수 있어요.";
  if(!(r.isHost&&r.isHost())) return "방을 만든 사람만 초대할 수 있어요.";
  if(r.G.phase!=="lobby") return "게임이 시작돼서 지금은 초대할 수 없어요.";
  if((r.G.players||[]).length>=(MAXG[o.game]||8)) return "방이 꽉 차서 초대할 수 없어요.";
  if(!FR.ready||!FR.ch||FR.ch===true) return "연결 중이에요. 잠시 후 다시 눌러 주세요.";
  return "";
}
/* 이 친구를 초대할 수 없는 이유(없으면 "") */
function invWhy(u){
  var w=invWhyMe();if(w) return w;
  if(!isU(u)||u===acc.uid) return "초대할 수 없는 사람이에요.";
  if(!frIs(u)) return "친구에게만 초대를 보낼 수 있어요.";
  var r=invRoom();
  if((r.G.players||[]).some(function(p){return p&&p.u===u;})) return "이미 같은 방에 있어요.";
  var here=FR.people.filter(function(x){return x.uid===u;});
  if(!here.length) return "오프라인이라 초대할 수 없어요.";
  var on=here.filter(function(x){return !x.away;});
  if(!on.length) return "자리비움 중이라 초대할 수 없어요.";
  var ok=on.filter(function(x){return x.v3;});
  if(!ok.length) return "예전 화면에 있어서 초대를 받을 수 없어요.";
  if(!ok.some(function(x){return x.ns===HNS;})) return HNS?"본 서버에 있어서 미리보기 방으로 초대할 수 없어요.":"미리보기에 있어서 초대할 수 없어요.";
  var t=INV.sent[u];if(t&&Date.now()-t<INV_GAP) return "방금 초대했어요. 30초 뒤에 다시 보낼 수 있어요.";
  return "";
}
function invSend(u){
  var w=invWhy(u);if(w){say(w);return false;}
  var now=Date.now();INV.log=INV.log.filter(function(t){return now-t<60000;});
  if(INV.log.length>=6){say("초대를 너무 많이 보냈어요. 잠시 후 다시 해 주세요.");return false;}
  var r=invRoom(),f=FR.list.filter(function(x){return x.id===u;})[0]||{};
  try{FR.ch.send({type:"broadcast",event:"finv",payload:{to:u,from:acc.uid,name:String(acc.name||"").slice(0,12),g:o.game,c:r.code,ns:HNS,n:(r.G.players||[]).length,m:MAXG[o.game]||8,pub:r.G.pub?1:0}});}
  catch(e){say("초대를 보내지 못했어요. 잠시 후 다시 해 주세요.");return false;}
  INV.sent[u]=now;INV.log.push(now);
  say((f.memo||f.name||"친구")+"님에게 "+(GN2[o.game]||"")+" 방 초대를 보냈어요.");
  if(FR.open)frRender();
  return true;
}
/* 받은 초대 */
function invOn(p){
  if(!p||!acc||p.to!==acc.uid||!isU(p.from)||p.from===acc.uid) return;
  if(p.ns!==HNS||!G3G[p.g]||typeof p.c!=="string"||!/^[A-Z0-9]{5}$/.test(p.c)) return;
  var now=Date.now();if(INV.last[p.from]&&now-INV.last[p.from]<20000) return;
  function go(){
    if(!frIs(p.from)) return;                       /* 친구가 아닌 사람의 초대는 버림 */
    if(N.cur&&!N.cur.closed&&N.cur.code===p.c) return;   /* 이미 그 방에 있음 */
    INV.last[p.from]=now;
    var f=FR.list.filter(function(x){return x.id===p.from;})[0]||{};
    var it={from:p.from,name:String(f.name||p.name||"친구").slice(0,12),memo:f.memo||"",g:p.g,c:p.c,t:now};
    INV.got=INV.got.filter(function(x){return x.from!==p.from&&now-x.t<INV_KEEP;});INV.got.unshift(it);INV.got=INV.got.slice(0,5);
    invPopup(it);if(FR.open)frRender();
  }
  if(frIs(p.from)) go();else frLoad().then(go);   /* 방금 친구가 됐으면 목록을 새로 읽고 확인 */
}
function invPopup(it){
  var old=document.getElementById("g3iPop");if(old)old.remove();
  var d=document.createElement("div");d.id="g3iPop";d.setAttribute("role","alert");
  d.innerHTML='<span><b>'+dn(it.name,it.from)+'</b>님이 <b>'+esc(GN2[it.g]||"")+'</b> 방에 초대했어요</span><button class="btn sm pri" data-y="1">들어가기</button><button class="btn sm ghost" data-y="0">나중에</button>';
  d.addEventListener("click",function(e){var b=e.target.closest("[data-y]");if(!b)return;d.remove();if(b.dataset.y==="1")invGo(it);else{invAns(it,0);}});
  document.body.appendChild(d);
  setTimeout(function(){if(d.isConnected){d.classList.add("out");setTimeout(function(){d.remove();},600);}},12000);
}
function invAns(it,ok){
  if(it.ans) return;it.ans=1;
  try{if(FR.ch&&FR.ch!==true)FR.ch.send({type:"broadcast",event:"finva",payload:{to:it.from,from:acc.uid,name:String(acc.name||"").slice(0,12),ok:ok?1:0,c:it.c}});}catch(e){}
}
function invGo(it){
  if(Date.now()-it.t>INV_KEEP){say("시간이 지난 초대예요. 친구에게 다시 보내 달라고 해 주세요.");invDrop(it);return;}
  var r=N.cur;if(r&&!r.closed&&r.G){say("지금 있는 방에서 나간 뒤에 친구 창의 '받은 초대'에서 들어갈 수 있어요.");return;}
  invAns(it,1);invDrop(it);
  var q=[];["t","hubns","net","debug"].forEach(function(n){var v=N.Q.get(n);if(v!==null&&/^[0-9a-zA-Z]{0,64}$/.test(v))q.push(n+(v?"="+v:""));});   /* 미리보기 열쇠·시험용 설정만 이어 감 */
  var url="../"+it.g+"/"+(q.length?"?"+q.join("&"):""),here=location.pathname.replace(/index\.html$/,"")+location.search;
  var a=document.createElement("a");a.href=url;
  if(a.pathname+a.search===here){location.hash=it.c;location.reload();}else location.href=url+"#"+it.c;
}
function invDrop(it){INV.got=INV.got.filter(function(x){return x!==it;});if(FR.open)frRender();}
/* 받은 사람의 답(들어가는 중 / 나중에) */
function invAnsOn(p){
  if(!p||!acc||p.to!==acc.uid||!isU(p.from)||!frIs(p.from)) return;
  var t=INV.sent[p.from];if(!t||Date.now()-t>INV_KEEP) return;
  delete INV.sent[p.from];
  var f=FR.list.filter(function(x){return x.id===p.from;})[0]||{};
  say((f.memo||f.name||"친구")+(p.ok?"님이 초대를 받고 들어오는 중이에요.":"님이 지금은 못 온대요."));
  if(FR.open)frRender();
}
/* 방 대기실의 방장에게만 보이는 '친구 초대' 단추(계정 줄은 첫 화면에만 있어서) */
function invBtnTick(){
  var r=invRoom(),on=!!(acc&&frOk()&&r&&r.isHost&&r.isHost()&&r.G.phase==="lobby");
  if(!on){if(INV.btn)INV.btn.hidden=true;return;}
  if(!INV.btn){
    var b=document.createElement("button");b.id="g3iBtn";b.type="button";b.textContent="친구 초대";b.title="온라인인 친구를 이 방으로 불러요";
    b.onclick=function(){if(window.G3PVLOCK){say("미리보기가 열린 뒤에 쓸 수 있어요.");return;}openFriends();};
    document.body.appendChild(b);INV.btn=b;
  }
  var full=(r.G.players||[]).length>=(MAXG[o.game]||8);
  INV.btn.hidden=false;INV.btn.disabled=full;INV.btn.title=full?"방이 꽉 찼어요":"온라인인 친구를 이 방으로 불러요";
}

/* ── 내 별명 바꾸기(마이페이지): 라운지와 같이 profiles.nick, 다른 회원과 겹치면 안 됨 ── */
function nickEdit(b){
  var box=b.querySelector("#g3aNick");if(!box) return;
  var inp=box.querySelector("input"),btn=box.querySelector("button"),m=box.querySelector("small");
  btn.onclick=function(){
    var v=inp.value.replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10);
    if(!v){m.textContent="별명을 적어 주세요.";return;}
    if(v===acc.name){m.textContent="지금 별명과 같아요.";return;}
    if(me.username&&v.toLowerCase()===String(me.username).toLowerCase()){m.textContent="별명은 아이디와 다르게 정해 주세요. 별명은 모두에게 보여요.";return;}
    var r=N.cur;if(r&&!r.closed&&r.G){m.textContent="방에서 나간 뒤에 바꿀 수 있어요.";return;}
    btn.disabled=true;m.textContent="확인하는 중…";
    rpc("nick_taken",{n:v}).then(function(t){
      if(t===true) throw new Error("taken");
      return N.sb().then(function(c){return c.from("profiles").update({nick:v}).eq("id",acc.uid);}).then(function(x){if(x.error)throw x.error;});
    }).then(function(){
      m.textContent="바꿨어요! 잠시 뒤 새로 불러와요.";try{localStorage.setItem("g3-name",v);}catch(e){}
      setTimeout(function(){location.reload();},700);
    },function(e){btn.disabled=false;m.textContent=/taken|nick taken|duplicate|unique/i.test(String(e&&e.message||""))?"이미 다른 회원이 쓰는 별명이에요.":"바꾸지 못했어요. 잠시 후 다시 해 주세요.";});
  };
}

/* ── 관리자: 이용 통계(최근 14일, 모든 게임). admin_usage2 는 관리자만 읽을 수 있음 ── */
var UGN={lounge:"첫 화면",yacht:"요트",onecard:"원카드",bowling:"볼링",golf:"골프",pool:"포켓볼",carom:"3구·4구",ludo:"루도",darts:"다트",yut:"윷놀이",hockey:"에어하키",tabletennis:"탁구",freecell:"프리셀",spider:"스파이더",klondike:"클론다이크",crossword:"십자말풀이",mines:"지뢰찾기",omok:"오목",alkkagi:"알까기",curling:"컬링",quiz:"퀴즈쇼",hills:"눈썰매 배달",pinball:"도깨비 야시장 핀볼",snowdef:"눈고개 수비대",archery:"바람 양궁",board:"털뭉치 보더즈",baseball:"한방 야구",blackjack:"블랙잭",holdem:"홀덤",mage:"견습 냥법사",plane:"다락방 비행기"};
/* 관리자: 연말 결산을 기간(12/20~1/15) 전에도 지금 데이터로 열어 봄. 첫 화면이 아니면 첫 화면 ?wrap=연도 로 이동 */
function openWrapEarly(){
  var d=new Date(),yr=d.getMonth()===0?d.getFullYear()-1:d.getFullYear();
  if(window.G3WRAP){window.G3WRAP.open(yr);return;}
  var m=location.pathname.match(/^\/pv3-[^\/]+\//);location.href=(m?m[0]+"lounge/":"/")+"?wrap="+yr;
}
function useHTML(L){
    L=Array.isArray(L)?L:[];if(!L.length)return note("아직 모인 숫자가 없어요.");
    function sum(f){return L.filter(f).reduce(function(a,r){return a+(+r.n||0);},0);}
    var gs=Object.keys(UGN).filter(function(g){return sum(function(r){return r.game===g;})>0;});
    L.forEach(function(r){if(gs.indexOf(r.game)<0)gs.push(r.game);});
    var days=[];L.forEach(function(r){if(days.indexOf(r.day)<0)days.push(r.day);});days.sort().reverse();
    var K=["visit","start","finish"];
    function cell(f){return K.map(function(k){return sum(function(r){return f(r)&&r.kind===k;});}).join(" / ");}
    var h='<p class="dim g3mNote">최근 14일 · 날짜별 합계 숫자만 있어요(누가 했는지는 남기지 않아요). 칸마다 <b>방문 / 시작한 판 / 끝낸 판</b>.</p>';
    h+='<div class="g3uW"><table class="g3uT"><thead><tr><th>게임</th><th>14일 합계</th></tr></thead><tbody>'+gs.map(function(g){return '<tr><td>'+esc(UGN[g]||g)+'</td><td>'+cell(function(r){return r.game===g;})+'</td></tr>';}).join("")+'</tbody></table></div>';
    h+='<div class="g3uW"><table class="g3uT"><thead><tr><th>날짜</th>'+gs.map(function(g){return '<th>'+esc(UGN[g]||g)+'</th>';}).join("")+'</tr></thead><tbody>'+days.map(function(d){return '<tr><td>'+esc(String(d).slice(5))+'</td>'+gs.map(function(g){return '<td>'+cell(function(r){return r.day===d&&r.game===g;})+'</td>';}).join("")+'</tr>';}).join("")+'</tbody></table></div>';
    function tab(t,col,names,ks){var keys=Object.keys(names).filter(function(v){return sum(function(r){return r[col]===v&&ks.indexOf(r.kind)>=0;})>0;});if(!keys.length)return "";
      return '<div class="g3uW"><table class="g3uT"><thead><tr><th>'+t+'</th>'+ks.map(function(k){return '<th>'+({visit:"방문",start:"시작한 판",finish:"끝낸 판"})[k]+'</th>';}).join("")+'</tr></thead><tbody>'+keys.map(function(v){return '<tr><td>'+names[v]+'</td>'+ks.map(function(k){return '<td>'+sum(function(r){return r[col]===v&&r.kind===k;})+'</td>';}).join("")+'</tr>';}).join("")+'</tbody></table></div>';}
    h+=tab("모드별","mode",{online:"사람끼리",bot:"봇 상대",solo:"혼자",rogue:"요트 로그라이크","-":"모름"},["start","finish"])
      +tab("기기 종류별","env",{pc:"PC",android:"안드로이드",ios:"아이폰·아이패드",kakao:"카카오톡 안 화면",other:"그 밖"},K)
      +tab("사람 수별(봇 제외)","size",{"1":"1명","2":"2명","3":"3명","4":"4명","5+":"5명 이상","-":"모름"},["start","finish"])
      +tab("걸린 시간별","len",{s:"5분 이하",m:"5~15분",l:"15분 넘게","-":"모름"},["finish"]);
    return h;
}
/* ── 관리자 창: 신고 · 이용 제한 · 오류 · 이용 통계 · 의견. 어느 게임·첫 화면에서나 계정 줄의 '관리'로 그 자리에서 엽니다.
   예전 라운지 요트 다이스의 관리 창과 같은 서버 함수(admin_reports/admin_bans/admin_ban/admin_unban/admin_report_done,
   admin_errors2, admin_usage2, admin_opinions2/admin_opinion_done)를 씁니다. 서버가 관리자인지 다시 확인합니다. ── */
var ADM={tab:"rep",seq:0,arm:null,n:{rep:0,op:0}};
var ADT=[["rep","신고"],["ban","이용 제한"],["err","오류"],["usage","이용 통계"],["op","의견"]];
var REASON={abuse:"욕설·비매너",spam:"광고·스팸",cheat:"부정행위",nickname:"부적절한 닉네임",other:"기타"};
var OGN={yacht:"요트 다이스",onecard:"원카드",blackjack:"블랙잭",holdem:"텍사스 홀덤",raid:"주사위 원정대",rogue:"요트 로그라이크",bowling:"볼링",golf:"골프",pool:"포켓볼",carom:"3구·4구",ludo:"루도",darts:"다트",yut:"윷놀이",hockey:"에어하키",tabletennis:"탁구",freecell:"프리셀",spider:"스파이더",klondike:"클론다이크",crossword:"십자말풀이",mines:"지뢰찾기 대전",omok:"오목",alkkagi:"알까기",curling:"컬링",quiz:"퀴즈쇼",hills:"눈썰매 배달",pinball:"도깨비 야시장 핀볼",snowdef:"눈고개 수비대",archery:"바람 양궁",board:"털뭉치 보더즈",baseball:"한방 야구",lounge:"첫 화면",zztest:"테스트",mage:"견습 냥법사",plane:"다락방 비행기"};
var OSN={home:"첫 화면",lobby:"대기실",game:"게임 중",over:"결과 화면",rogue:"로그라이크"};
function fmtD(s){var d=new Date(s),p=function(n){return String(n).padStart(2,"0");};return isNaN(d)?"":(d.getMonth()+1)+"/"+d.getDate()+" "+p(d.getHours())+":"+p(d.getMinutes());}
function devTag(c){return c?'<span class="dim">기기 '+esc(String(c).slice(-6))+'</span>':"";}
function admCount(){
  return Promise.all([
    rpc("admin_reports").then(function(L){ADM.n.rep=(L||[]).filter(function(r){return r.status!=="done";}).length;},function(){}),
    rpc("admin_opinions2").then(function(L){ADM.n.op=(L||[]).filter(function(r){return !r.done;}).length;},function(){})
  ]).then(function(){me.admN=ADM.n.rep+ADM.n.op;});
}
function admTabs(){
  return ADT.map(function(t){var n=ADM.n[t[0]];return '<button class="btn sm'+(t[0]===ADM.tab?' on':'')+'" data-t="'+t[0]+'">'+t[1]+(n?' <span class="g3aDot">'+(n>9?"9+":n)+'</span>':'')+'</button>';}).join("");
}
function openAdm(tab){
  if(tab)ADM.tab=tab;
  var b=pop("관리",'<div class="g3mTabs" role="tablist">'+admTabs()+'</div><div class="g3mBody"></div>');
  b.classList.add("g3m");b.parentNode.classList.add("g3mPop");
  b.querySelector(".g3mTabs").onclick=function(e){var t=e.target.closest("[data-t]");if(!t)return;ADM.tab=t.dataset.t;admLoad(b);};
  b.querySelector(".g3mBody").onclick=function(e){admAct(e,b);};
  admLoad(b);
}
function admLoad(b){
  var seq=++ADM.seq,tab=ADM.tab,box=b.querySelector(".g3mBody");ADM.arm=null;
  b.querySelector(".g3mTabs").innerHTML=admTabs();
  box.innerHTML=note("불러오는 중…");
  var live=function(){return seq===ADM.seq&&ov&&!ov.hidden&&b.isConnected;};
  var fail=function(){if(live())box.innerHTML=note("불러오지 못했어요. 관리자 계정으로 로그인했는지 확인해 주세요.");};
  if(tab==="rep") rpc("admin_reports").then(function(L){if(!live())return;L=L||[];ADM.n.rep=L.filter(function(r){return r.status!=="done";}).length;admBadge(b);box.innerHTML=repHTML(L);},fail);
  else if(tab==="ban") rpc("admin_bans").then(function(L){if(live())box.innerHTML=banHTML(L||[]);},fail);
  else if(tab==="err") rpc("admin_errors2",{days:14}).then(function(d){if(live())box.innerHTML=errHTML(d||{});},fail);
  else if(tab==="usage") rpc("admin_usage2",{days:14}).then(function(L){if(live())box.innerHTML=useHTML(L);},fail);
  else rpc("admin_opinions2").then(function(L){if(!live())return;L=L||[];ADM.n.op=L.filter(function(r){return !r.done;}).length;admBadge(b);box.innerHTML=opHTML(L);opImgs(box);},fail);
}
function admBadge(b){me.admN=ADM.n.rep+ADM.n.op;b.querySelector(".g3mTabs").innerHTML=admTabs();if(box){box._h="";paint();}}
function repHTML(L){
  if(!L.length)return note("아직 신고가 없어요.");
  return '<ul class="g3mL">'+L.map(function(r){
    var who=esc(r.target_name||"")+(r.target_username?' <span class="dim">@'+esc(r.target_username)+'</span>':' '+devTag(r.target_cid));
    var why=(REASON[r.reason]||r.reason||"")+(r.detail?": "+String(r.detail).slice(0,80):"");
    var ban=(r.target_uid||r.target_cid)?'<div class="g3mBan"><select data-days aria-label="제한 기간"><option value="1">1일</option><option value="3">3일</option><option value="7" selected>7일</option><option value="30">30일</option><option value="">영구 제명</option></select>'+
      '<label class="g3mChk"><input type="checkbox" data-ip> IP도 막기</label><input type="text" data-why maxlength="200" value="'+esc(why)+'" aria-label="제한 사유"><button class="btn sm" data-ban="'+r.id+'">이용 제한</button></div>':"";
    return '<li class="'+(r.status==="done"?"done":"")+'" data-rid="'+r.id+'" data-uid="'+esc(r.target_uid||"")+'" data-cid="'+esc(r.target_cid||"")+'" data-name="'+esc(r.target_name||"")+'">'+
      '<div class="g3mH"><span class="g3mTag">'+esc(REASON[r.reason]||r.reason)+'</span><b>'+who+'</b>'+(r.times_reported>1?'<span class="g3mWarn">누적 '+r.times_reported+'회</span>':'')+'<span class="g3mD">'+fmtD(r.created_at)+(r.status==="done"?" · 처리함":"")+'</span></div>'+
      '<div class="g3mSub">신고자 '+(r.reporter_name?esc(r.reporter_name):"로그인 안 함")+' '+devTag(r.reporter_cid)+(r.same_ip?' <span class="g3mWarn">신고자와 같은 IP</span>':'')+'</div>'+
      (r.detail?'<div>'+esc(r.detail)+'</div>':'')+
      (r.context?'<details><summary>증거 보기 (채팅·글)</summary><pre>'+esc(r.context)+'</pre></details>':'')+
      (r.status!=="done"?'<div class="g3mActs"><button class="btn sm ghost" data-done="'+r.id+'">처리 완료</button></div>':'')+ban+'</li>';
  }).join("")+'</ul>';
}
function banHTML(L){
  if(!L.length)return note("이용 제한 기록이 없어요.");
  return '<ul class="g3mL">'+L.map(function(x){
    return '<li class="'+(x.active?"":"done")+'"><div class="g3mH"><b>'+esc(x.target_name||"")+(x.target_username?' <span class="dim">@'+esc(x.target_username)+'</span>':'')+'</b>'+devTag(x.target_cid)+(x.ip_count?'<span class="g3mWarn">IP '+x.ip_count+'개</span>':'')+'<span class="g3mD">'+fmtD(x.created_at)+'</span></div>'+
      '<div>사유: '+esc(x.reason)+'</div><div class="g3mSub">'+(x.lifted_at?"해제됨 ("+fmtD(x.lifted_at)+")":x.until?(x.active?fmtD(x.until)+"까지":"기간 끝남"):"영구 제명")+'</div>'+
      (x.active?'<div class="g3mActs"><button class="btn sm ghost" data-unban="'+x.id+'">제한 풀기</button></div>':'')+'</li>';
  }).join("")+'</ul>';
}
/* 오류 종류에 한글 설명(새로 남기는 튕김·화면 나감 기록) */
var EKIND=[[/^WebGL context lost/,"그래픽 장치(WebGL) 끊김: 화면이 까매지거나 멈춤. 그래픽 메모리 부족·드라이버 재시작"],
  [/^WebGL context creation error/,"3D 화면을 만들지 못함"],
  [/^WebGL context not restored/,"그래픽 장치가 끊긴 뒤 돌아오지 않음: 화면이 까만 채로 멈춰 새로고침 안내를 띄움"],
  [/^Page ended abnormally during a game/,"판 도중 페이지가 비정상으로 끝남: 탭 충돌·메모리 부족·강제 종료 (다음 방문 때 보내짐)"],
  [/^Page ended during a game while in background/,"판 도중 다른 앱·탭에 가 있는 사이 브라우저가 페이지를 닫음 (다음 방문 때 보내짐)"],
  [/^Room connection failed/,"방 연결이 끊겨 첫 화면으로 나가짐"],
  [/^Unhandled rejection/,"처리하지 못한 비동기 오류"]];
function ekind(m){for(var i=0;i<EKIND.length;i++)if(EKIND[i][0].test(m||""))return EKIND[i][1];return "";}
function errHTML(d){
  var L=d.groups||[],E=d.by_env||[];
  if(!L.length)return note("최근 14일 동안 모인 오류가 없어요.");
  var env=function(a){return (a||[]).map(function(x){return '<span class="g3mEnv">'+esc(x.br||"모름")+' · '+esc(x.size||"")+' <b>'+x.n+'건</b>'+(x.devices>1?' (기기 '+x.devices+'대)':'')+'</span>';}).join("");};
  /* 게임별로 묶음: 많이 난 게임부터, 게임 안에서는 최근 것부터 */
  var by={},order=[];
  L.forEach(function(r){var g=r.game||"?";if(!by[g]){by[g]={n:0,k:0,dev:0,last:"",list:[]};order.push(g);}var b=by[g];b.n+=r.n;b.k++;b.dev+=r.devices||0;if(!b.last||r.last_at>b.last)b.last=r.last_at;b.list.push(r);});
  order.sort(function(a,b){return by[b].n-by[a].n;});
  var sum='<div class="g3mBox"><b>게임별 오류</b><div class="g3mEnvs">'+order.map(function(g){var b=by[g];return '<button type="button" class="g3mEnv g3mGo" data-ego="'+esc(g)+'">'+esc(OGN[g]||g)+' <b>'+b.n+'건</b> · '+b.k+'종류 · 최근 '+fmtD(b.last)+'</button>';}).join("")+'</div></div>';
  var item=function(r){
    var k=ekind(r.msg);
    return '<li><div class="g3mH"><b class="g3mMsg">'+esc(k||r.msg)+'</b><span class="g3mWarn">'+r.n+'번 · 기기 '+r.devices+'대</span><span class="g3mD">'+fmtD(r.last_at)+'</span></div>'+
      (k?'<div class="g3mSub">'+esc(r.msg)+'</div>':'')+
      '<div class="g3mSub">'+esc(OSN[r.screen]||r.screen||"")+' · 버전 '+esc(r.ver||"")+' · 화면 '+(r.vw||"?")+'×'+(r.vh||"?")+' · '+esc(r.br||"")+'</div>'+
      '<div class="g3mEnvs">'+env(r.envs)+'</div>'+((r.vers||[]).length>1?'<div class="g3mSub">난 버전: '+r.vers.map(esc).join(", ")+'</div>':'')+
      ((r.envs||[]).length===1&&r.n>=3?'<div class="g3mSub"><b>이 환경에서만 났어요.</b></div>':'')+
      (r.src?'<div class="g3mSub">'+esc(r.src)+'</div>':'')+(r.stack?'<details><summary>호출 위치</summary><pre>'+esc(r.stack)+'</pre></details>':'')+'</li>';
  };
  return '<p class="dim g3mNote">최근 14일 · 게임별로, 같은 오류끼리 묶었어요. 보내기를 허락한 사람의 것만 모여요. 계정·별명·채팅·IP는 모으지 않아요. 갑자기 튕기거나 화면이 나간 경우(그래픽 끊김·탭 충돌·방 연결 끊김)도 함께 모여요.</p>'+sum+
    (E.length?'<div class="g3mBox"><b>어떤 환경에서 오류가 많이 났나</b><div class="g3mEnvs">'+E.map(function(x){return '<span class="g3mEnv">'+esc(x.br||"모름")+' · '+esc(x.size||"")+' <b>'+x.n+'건</b> (기기 '+x.devices+'대, '+x.kinds+'종류)</span>';}).join("")+'</div></div>':'')+
    order.map(function(g){var b=by[g];return '<h3 class="g3mG" data-eg="'+esc(g)+'">'+esc(OGN[g]||g)+' <span class="dim">'+b.n+'건 · '+b.k+'종류</span></h3><ul class="g3mL">'+b.list.map(item).join("")+'</ul>';}).join("");
}
function opHTML(L){
  if(!L.length)return note("아직 들어온 의견이 없어요.");
  return '<ul class="g3mL">'+L.map(function(r){
    return '<li class="'+(r.done?"done":"")+'"><div class="g3mH"><b>'+esc(OGN[r.game]||r.game)+' · '+esc(OSN[r.screen]||r.screen||"")+'</b><span class="g3mD">'+fmtD(r.at)+(r.done?" · 읽음":"")+'</span></div>'+
      '<div class="g3mTxt">'+esc(r.body)+'</div><div class="g3mSub">버전 '+esc(r.ver||"")+' · 화면 '+(r.vw||"?")+'×'+(r.vh||"?")+' · '+esc(r.br||"")+'</div>'+
      (Array.isArray(r.images)&&r.images.length?'<div class="g3mImgs" data-imgs="'+esc(r.images.join(","))+'"></div>':'')+
      (r.done?'':'<div class="g3mActs"><button class="btn sm ghost" data-opdone="'+r.id+'">읽음 표시</button></div>')+'</li>';
  }).join("")+'</ul>';
}
/* 의견에 붙은 사진: 비공개 저장소(reports)라 1시간짜리 서명 주소로 보여 줌 */
function opImgs(box){
  box.querySelectorAll("[data-imgs]").forEach(function(d){
    var list=d.dataset.imgs.split(",").filter(function(x){return /^u\/[a-z0-9-]{8,40}\.jpg$/.test(x);});if(!list.length)return;
    N.sb().then(function(c){return c.storage.from("reports").createSignedUrls(list,3600);}).then(function(r){
      ((r&&r.data)||[]).forEach(function(x){if(!x||!x.signedUrl)return;var a=document.createElement("a");a.href=x.signedUrl;a.target="_blank";a.rel="noopener";var im=document.createElement("img");im.src=x.signedUrl;im.alt="첨부 사진";a.appendChild(im);d.appendChild(a);});
    },function(){});
  });
}
/* 되돌리기 어려운 것(제한·제한 풀기)은 두 번 눌러야 함(공통 상점의 사기와 같은 방식, 확인 창 없음) */
function admArm(btn,key,txt){
  if(ADM.arm===key)return true;
  if(ADM.arm&&ADM.arm.b){ADM.arm.b.textContent=ADM.arm.t;ADM.arm.b.classList.remove("pri");}
  ADM.arm=key;key.b=btn;key.t=btn.textContent;btn.textContent=txt;btn.classList.add("pri");
  return false;
}
function admAct(e,b){
  var btn=e.target.closest("button");if(!btn||btn.disabled)return;
  var d=btn.dataset,p,ok="처리했어요.";
  if(d.ego){var h=b.querySelector('[data-eg="'+d.ego+'"]');if(h)h.scrollIntoView({block:"start",behavior:"smooth"});return;}   /* 오류: 게임별 목록으로 이동 */
  if(d.done) p=rpc("admin_report_done",{rep_id:+d.done});
  else if(d.opdone) p=rpc("admin_opinion_done",{op_id:+d.opdone});
  else if(d.unban){var k1=btn._k||(btn._k={});if(!admArm(btn,k1,"한 번 더 누르면 풀어요"))return;p=rpc("admin_unban",{ban_id:+d.unban});ok="제한을 풀었어요.";}
  else if(d.ban){
    var li=btn.closest("li"),days=li.querySelector("[data-days]").value,ip=li.querySelector("[data-ip]").checked,why=li.querySelector("[data-why]").value.trim()||"관리자 판단",name=li.dataset.name||"이 사용자";
    var k2=btn._k||(btn._k={});
    if(!admArm(btn,k2,name+" "+(days?days+"일":"영구")+(ip?"·IP":"")+" 제한 · 한 번 더"))return;
    p=rpc("admin_ban",{t_uid:li.dataset.uid||null,t_cid:li.dataset.cid||null,t_name:name,p_reason:why,days:days?+days:null,with_ip:ip}).then(function(){return rpc("admin_report_done",{rep_id:+li.dataset.rid});});
    ok="이용을 제한했어요.";
  }else return;
  btn.disabled=true;ADM.arm=null;
  p.then(function(){say(ok);admLoad(b);},function(err){btn.disabled=false;say(/cannot ban admin/.test(String(err&&err.message))?"관리자는 제한할 수 없어요.":"처리하지 못했어요.");});
}
/* ───── 이용 통계(라운지와 같은 stat_bump2): 날짜별 합계 숫자만. 누가 했는지·기기 번호는 보내지 않음 ─────
   방문 = 하루에 한 번(게임마다, 첫 화면은 lounge). 시작/끝 = 그 판을 돌리는 기기(방장, 혼자 하기는 나)만 한 번씩.
   미리보기·내 컴퓨터에서 연 화면은 zztest 로 셈(관리 통계에서 빠짐). */
var USE={r:null,ph:"",t0:0};
var USEG={yacht:1,onecard:1,bowling:1,golf:1,pool:1,carom:1,ludo:1,darts:1,yut:1,hockey:1,tabletennis:1,freecell:1,spider:1,klondike:1,crossword:1,mines:1,omok:1,alkkagi:1,curling:1,quiz:1,hills:1,pinball:1,snowdef:1,archery:1,board:1,baseball:1,blackjack:1,holdem:1,lounge:1,mage:1,plane:1};
function useEnv(){try{var u=navigator.userAgent||"";return /KAKAOTALK/i.test(u)?"kakao":/Android/i.test(u)?"android":/iPhone|iPad|iPod/.test(u)?"ios":/Windows|Macintosh|Mac OS X|Linux|CrOS/.test(u)?"pc":"other";}catch(e){return "other";}}
function useGame(){return N.NS==="live"&&!/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)?o.game:"zztest";}
function bump(kind,x){x=x||{};if(NODB||!USEG[o.game])return;
  N.sb().then(function(c){return c.rpc("stat_bump2",{p_game:useGame(),p_kind:kind,p_mode:x.mode||"-",p_env:useEnv(),p_size:x.size||"-",p_len:x.len||"-"});}).then(null,function(){});}
function useMS(r){var ps=(r.G&&r.G.players)||[],bots=ps.filter(function(p){return p&&p.bot;}).length,hum=ps.length-bots,sz=function(n){return n>=5?"5+":String(Math.max(1,n));};
  if(!r.solo&&!r.G.solo&&hum>=2)return {mode:"online",size:sz(hum)};return {mode:bots?"bot":"solo",size:"1"};}
function useLen(t0){if(!(t0>0))return "-";var m=(Date.now()-t0)/60000;return m<0||m>600?"-":m<=5?"s":m<=15?"m":"l";}
function useTick(){
  try{
    var r=N.cur;if(!r||r.closed||!r.G){USE.r=null;USE.ph="";return;}
    if(r!==USE.r){USE.r=r;USE.ph="";}
    var ph=r.G.phase,was=USE.ph,solo=r.solo||r.G.solo;if(ph===was)return;USE.ph=ph;
    if(!(r.isHost&&r.isHost()))return;
    if(ph==="play"&&(was==="lobby"||was==="over"||(solo&&!was))){USE.t0=Date.now();bump("start",useMS(r));}
    else if(ph==="over"&&was==="play"&&USE.t0){var x=useMS(r);x.len=useLen(USE.t0);USE.t0=0;bump("finish",x);}
  }catch(e){}
}
function useStart(){
  if(NODB||!USEG[o.game])return;
  try{var d=new Date(),day=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(),k="g3-vis-"+o.game;if(localStorage.getItem(k)!==day){localStorage.setItem(k,day);bump("visit");}}catch(e){}
  setInterval(useTick,500);
}
window.G3ACCT={
  init:function(opt){o=opt||{};box=document.createElement("div");box.className="g3aBar";box.addEventListener("click",click);
    pre=snapRead();paint();
    /* 자리 잡아 둔 빈 칸(#acctBar·#acctMount, acct.css 가 미리 높이를 잡음) 안에 넣어 화면이 밀리지 않게 */
    if(o.mount){if(/^(acctBar|acctMount)$/.test(o.mount.id)&&!o.mount.firstChild)o.mount.appendChild(box);else o.mount.parentNode.insertBefore(box,o.mount);}load();useStart();shopLink();
    if(!NODB&&!document.getElementById("g3opsJs")){var sc=document.createElement("script");sc.id="g3opsJs";sc.src=BASE+"ops.js?v="+VER;sc.onload=function(){if(window.G3OPS)window.G3OPS.start({ask:o.game==="lounge",mount:box});};document.head.appendChild(sc);}
    /* 빠른 매칭(qmatch.js): 게임 첫 화면 "방 만들기" 옆 단추, 라운지 첫 화면 줄 */
    if(!NODB&&!document.getElementById("g3qmJs")){var qs=document.createElement("script");qs.id="g3qmJs";qs.src=BASE+"qmatch.js?v="+VER;document.head.appendChild(qs);}
    /* 친구 목록의 난입하기로 왔으면 주소의 표시(fj)는 지움(게임은 이미 읽었음) */
    if(N.Q.has("fj")){var q=new URLSearchParams(location.search);q.delete("fj");var r=q.toString();history.replaceState(null,"",location.pathname+(r?"?"+r:"")+location.hash);}},
  _k:{esc:esc,note:note,pop:pop,rpc:rpc,say:say,acc:function(){return acc;},me:function(){return me;},game:function(){return o.game;},live:function(){return useGame()!=="zztest";},
    close:function(){if(ov)ov.hidden=true;},repaint:function(){if(box){box._h="";paint();}}},
  /* 채팅 이름 메뉴: inv.why(uid) 초대 못 하는 이유("" 면 가능, null 이면 초대 단추 안 보임), inv.send(uid), fr(uid) 친구 상태, add(uid) 친구 요청 */
  inv:{why:function(u){if(!acc||!frOk()||!invRoom()||!frIs(u))return null;return invWhy(u);},send:function(u){return invSend(u);}},
  fr:function(u){if(!acc||!frOk()||!isU(u))return "";if(u===acc.uid)return "me";if(frIs(u))return "friend";if(FR.out[u])return "out";if(FR.inc.some(function(r){return r.id===u;}))return "inc";return "none";},
  add:function(u){return FR.inc.some(function(r){return r.id===u;})?frRespond(u,true):frRequest(u);},
  quest:openQuest,my:openMy,admin:function(t){if(me.admin)openAdm(t);},shop:openShop,friends:openFriends,_fr:FR,
  /* 첫 화면 카드: f(r) 를 접속 상태가 바뀔 때마다 부름. r = {yacht:{play,wait,names},...} */
  onLive:function(f){FR.ls.push(f);lcJoin();f(liveCount());},rank:openRank,login:openLogin,refresh:load
};
window.addEventListener("g3deco",function(){if(box){box._h="";paint();}if(FR.open)frRender();if(RK.re)RK.re();});
})();
