/* 새 게임들이 함께 쓰는 계정 줄: 로그인·가입·로그아웃, 퀘스트, 마이페이지, 상점(게임별 꾸미기), 순위.
   라운지 요트 다이스와 같은 계정·서버 기능을 그대로 씁니다(아이디@yacht-dice.local, quests, quest_claim, attend,
   profile_of, my_points, my_level, leaderboard, g3_rank_board, equip_item). 새 서버 기능은 없습니다.
   상점은 따로 두지 않습니다: 게임마다 첫 화면의 '꾸미기'가 상점입니다(눌러 보면 3D로 미리보기, 사기·장착).
   쓰는 법: G3ACCT.init({game:"yacht", mount:요소, nick:별명 함수, say:알림 함수}) */
(function(){
"use strict";
var N=window.G3NET,NODB=N.Q.has("nodb"),MAIL="@yacht-dice.local";
var o={},acc=null,me={},box=null,ov=null,busy=false;
var GN={yacht:"요트 다이스",onecard:"원카드",bowling:"볼링",golf:"골프",pool:"포켓볼",ludo:"루도",darts:"다트"};
var URL_={yacht:"../yacht/",bowling:"../bowling/",golf:"../golf/",pool:"../pool/",ludo:"../ludo/",darts:"../darts/",onecard:"/onecard/",raid:"/raid/",rogue:"/yacht-dice/"};
var QGO={yacht:"요트 다이스로",rogue:"요트 로그라이크로",onecard:"원카드로",raid:"주사위 원정대로"};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a||{});}).then(function(r){if(r.error)throw r.error;return r.data;});}
function say(t){if(o.say)o.say(t);}
function kst(){return new Date(Date.now()+9*3600e3).toISOString().slice(0,10);}

/* ── 계정 줄 ── */
function paint(){
  if(!box) return;
  if(NODB){box.innerHTML='<span class="g3aWho dim">서버를 쓰지 않는 시험 주소예요.</span>';return;}
  var h;
  if(!acc) h='<div class="g3aTop"><span class="g3aWho dim">로그인하면 전적·순위·포인트가 남아요.</span></div><div class="g3aBtns"><button class="btn sm pri" data-a="login">로그인 / 가입</button><button class="btn sm" data-a="quest">퀘스트</button><button class="btn sm" data-a="rank">순위</button></div>';
  else h='<div class="g3aTop"><span class="g3aWho"><b>'+(window.G3DECO?window.G3DECO.nameHTML(me.username||acc.name,acc.uid):esc(me.username||acc.name))+'</b>'+(me.level?'<span class="g3aLv">Lv'+me.level+'</span>':'')+(me.wins!=null?'<span class="dim"> · 통산 '+me.wins+'승</span>':'')+'</span><span class="g3aLinks">'+(me.admin?'<a href="/yacht-dice/" class="dim">관리</a>':'')+'<button class="g3aLink" data-a="logout">로그아웃</button></span></div>'+
    '<div class="g3aBtns"><button class="btn sm" data-a="quest">퀘스트'+(me.qleft?' <span class="g3aDot">'+me.qleft+'</span>':'')+'</button><button class="btn sm" data-a="my">마이페이지</button><button class="btn sm" data-a="rank">순위</button></div>';
  if(box._h!==h){box._h=h;box.innerHTML=h;}
}
function click(e){
  var b=e.target.closest("[data-a]");if(!b) return;var a=b.dataset.a;
  if(window.G3PVLOCK&&a!=="logout"){say("미리보기가 열린 뒤에 쓸 수 있어요.");return;}
  if(a==="login") openLogin();
  else if(a==="logout") N.sb().then(function(c){return c.auth.signOut();}).then(function(){location.reload();},function(){location.reload();});
  else if(a==="quest") openQuest();
  else if(a==="my") openMy();
  else if(a==="rank") openRank();
}
/* ── 팝업 틀 ── */
function pop(title,body){
  if(!ov){ov=document.createElement("div");ov.id="g3a";ov.hidden=true;document.body.appendChild(ov);
    ov.addEventListener("click",function(e){if(e.target===ov||e.target.closest("[data-x]"))ov.hidden=true;});}
  ov.innerHTML='<div class="panel wide g3aPop"><div class="g3aHead"><h1>'+esc(title)+'</h1><button class="btn sm ghost" data-x>닫기</button></div><div class="g3aBody">'+body+'</div></div>';
  ov.hidden=false;return ov.querySelector(".g3aBody");
}
function note(t){return '<p class="dim" style="padding:8px">'+t+'</p>';}

/* ── 로그인·가입: 라운지 요트 다이스와 같은 계정 ── */
function openLogin(){
  var b=pop("로그인 / 가입",'<p class="dim">라운지의 모든 게임이 같은 계정을 써요. 이메일 없이 아이디와 비밀번호로 가입해요. 비밀번호를 잊으면 스스로 찾을 수 없으니, 그럴 땐 운영자에게 바꿔 달라고 해 주세요.</p>'+
    '<label class="fld"><span>아이디</span><input id="g3aId" maxlength="16" autocomplete="username" autocapitalize="off"></label>'+
    '<label class="fld"><span>비밀번호</span><input id="g3aPw" type="password" autocomplete="current-password"></label>'+
    '<p id="g3aMsg" class="dim"></p><div class="row"><button class="btn pri" id="g3aIn" style="flex:1">로그인</button><button class="btn" id="g3aUp" style="flex:1">새로 가입하기</button></div>');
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
  var nick=o.nick?String(o.nick()||"").slice(0,12):"";
  N.sb().then(function(c){
    if(!sign) return c.auth.signInWithPassword({email:id+MAIL,password:pw});
    return Promise.all([rpc("nick_taken",{n:id}).then(null,function(){return false;}),nick?rpc("nick_taken",{n:nick}).then(null,function(){return false;}):false]).then(function(t){
      if(t[0]===true) throw new Error("이미 쓰이고 있는 아이디예요. 다른 아이디를 써 주세요.");
      if(t[1]===true) throw new Error("별명이 이미 사용 중이에요. 첫 화면에서 별명을 바꾼 뒤 가입해 주세요.");
      return c.auth.signUp({email:id+MAIL,password:pw,options:{data:{username:id,nick:nick||null}}});
    });
  }).then(function(r){
    if(r.error) throw r.error;if(!r.data||!r.data.session) throw new Error("x");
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
    me.qleft=acc?d.list.filter(function(q){return !q.claimed&&(+q.cur||0)>=q.goal;}).length:0;paint();
    b.innerHTML='<div class="g3aQh"><b>오늘의 퀘스트</b><small class="dim">매일 0시에 바뀌어요</small></div><ul class="g3aQ">'+day.map(qRow).join("")+'</ul>'+
      '<div class="g3aQh"><b>이번 주 퀘스트</b><small class="dim">월요일 0시에 바뀌어요</small></div><ul class="g3aQ">'+wk.map(qRow).join("")+'</ul>'+
      note(acc?"다 채운 퀘스트는 받기를 눌러야 포인트가 들어와요. 판이 끝난 뒤 조금 있다가 반영돼요.":"로그인하면 퀘스트를 채우고 포인트를 받을 수 있어요.");
    b.onclick=function(e){var t=e.target.closest("[data-qc]");if(!t||busy)return;busy=true;t.disabled=true;
      rpc("quest_claim",{p_id:t.dataset.qc}).then(function(r){busy=false;say(r&&r.ok?(r.dup?"이미 받은 퀘스트예요.":"퀘스트 완료! +"+r.pts+"P"):"아직 받을 수 없어요. 잠시 뒤에 다시 눌러 주세요.");openQuest();},function(){busy=false;say("아직 받을 수 없어요. 잠시 뒤에 다시 눌러 주세요.");openQuest();});};
  },function(){b.innerHTML=note("퀘스트를 불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}

/* ── 마이페이지: 전적 · 포인트 · 레벨 · 칭호 ── */
function ptsRows(pt){
  var n=function(x){return +x||0;},r=[["요트 대전",n(pt.games)+"판",n(pt.win_pts)],["원카드 대전",n(pt.oc_games)+"판",n(pt.oc_win_pts)]];
  if(pt.tg_games)r.push(["블랙잭·홀덤 대전",n(pt.tg_games)+"판",n(pt.tg_win_pts)]);
  if(pt.g3_games)r.push(["3D 게임 대전",n(pt.g3_games)+"판",n(pt.g3_win_pts)]);
  r.push(["매일 첫 판","",n(pt.daily_pts)],["봇전","",n(pt.bot_pts)+n(pt.oc_bot_pts)+n(pt.tg_bot_pts)+n(pt.g3_bot_pts)]);
  if(pt.rg_pts)r.push(["요트 로그라이크","",n(pt.rg_pts)]);if(pt.q_pts)r.push(["퀘스트","",n(pt.q_pts)]);if(pt.rk_pts)r.push(["순위 보상","",n(pt.rk_pts)]);
  if(pt.ach_pts)r.push(["업적","",n(pt.ach_pts)]);if(pt.att_days)r.push(["출석",pt.att_days+"일",n(pt.att_pts)]);if(pt.lv_pts)r.push(["레벨 보상","",n(pt.lv_pts)]);
  if(pt.spent)r.push(["상점에서 사용","",-pt.spent]);
  return '<table class="sheet"><tbody>'+r.map(function(x){return '<tr><td style="text-align:left">'+x[0]+(x[1]?' <small class="dim">'+x[1]+'</small>':'')+'</td><td class="num">'+(x[2]<0?"":"+")+x[2]+'P</td></tr>';}).join("")+'</tbody></table>';
}
function openMy(){
  var b=pop("마이페이지",note("불러오는 중…"));if(!acc){b.innerHTML=note("로그인하면 볼 수 있어요.");return;}
  Promise.all([rpc("profile_of",{uid:acc.uid}),rpc("my_points").then(null,function(){return null;}),rpc("my_level").then(null,function(){return null;}),
    N.sb().then(function(c){return Promise.all([c.from("owned").select("item_id").eq("user_id",acc.uid),c.from("items").select("id,name,sort,data").eq("kind","title").order("sort"),c.from("profiles").select("eq_title").eq("id",acc.uid).single()]);}).then(null,function(){return null;})])
  .then(function(r){
    var d=r[0]||{},pt=r[1],lv=r[2]||{},t=r[3],h='';
    h+='<div class="g3aStat"><div><b>'+(lv.level?"Lv "+lv.level:"-")+'</b><span>레벨</span></div><div><b>'+(+d.wins||0)+'승</b><span>요트 대전 '+(+d.games||0)+'판</span></div><div><b>'+(pt?pt.balance+"P":"-")+'</b><span>내 포인트</span></div></div>';
    if(pt) h+='<details class="g3aDet"><summary>포인트 내역</summary>'+ptsRows(pt)+'</details>';
    if(t&&t[0]&&t[1]&&!t[1].error){
      var have={};(t[0].data||[]).forEach(function(x){have[x.item_id]=1;});var mine=(t[1].data||[]).filter(function(x){return have[x.id];}),cur=t[2]&&t[2].data&&t[2].data.eq_title||null;
      h+='<div class="g3aQh"><b>내 칭호 '+mine.length+'개</b><small class="dim">대표 칭호 하나만 다른 사람에게 보여요</small></div><div class="g3aTitles">'+
        '<button class="btn sm'+(cur?"":" pri")+'" data-ttl="">안 보이기</button>'+mine.map(function(x){return '<button class="btn sm'+(x.id===cur?" pri":"")+'" data-ttl="'+esc(x.id)+'">'+(window.G3DECO&&x.data&&x.data.t?window.G3DECO.titleOf(x.data):esc(x.name))+'</button>';}).join("")+'</div>';
    }
    h+=note('업적 · 출석 달력 · 목소리 설정 등 더 자세한 내용은 <a href="/yacht-dice/">라운지 요트 다이스 마이페이지</a>에 있어요.');
    b.innerHTML=h;
    b.onclick=function(e){var x=e.target.closest("[data-ttl]");if(!x||busy)return;busy=true;
      rpc("equip_item",{slot:"title",item:x.dataset.ttl||null}).then(function(){busy=false;say(x.dataset.ttl?"대표 칭호를 바꿨어요.":"칭호를 숨겼어요.");if(window.G3DECO)window.G3DECO.refresh(acc.uid);openMy();},function(){busy=false;say("바꾸지 못했어요. 잠시 후 다시 해 주세요.");});};
  },function(){b.innerHTML=note("불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}

/* ── 순위: 게임마다 1등 횟수 ── */
var RK={g:null,p:"week"},PER={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function openRank(){
  if(!RK.g) RK.g=GN[o.game]?o.game:"yacht";
  var b=pop("순위",'<div class="g3aTabs">'+Object.keys(GN).map(function(g){return '<button class="btn sm'+(RK.g===g?" pri":"")+'" data-g="'+g+'">'+GN[g]+'</button>';}).join("")+'</div>'+
    '<div class="seg" style="margin-top:6px">'+Object.keys(PER).map(function(p){return '<button data-p="'+p+'"'+(RK.p===p?' class="on"':'')+'>'+PER[p]+'</button>';}).join("")+'</div><div class="sheetwrap" id="g3aRk" style="margin-top:8px;min-height:120px">'+note("불러오는 중…")+'</div>');
  b.onclick=function(e){var x=e.target.closest("[data-g],[data-p]");if(!x)return;if(x.dataset.g)RK.g=x.dataset.g;else RK.p=x.dataset.p;openRank();};
  var g=RK.g,p=RK.p,el=b.querySelector("#g3aRk");
  if(NODB){el.innerHTML=note("서버를 쓰지 않는 시험 주소예요.");return;}
  (g==="yacht"?rpc("leaderboard",{period:p}):g==="onecard"?rpc("oc_leaderboard",{period:p}):rpc("g3_rank_board",{p_game:g,p_period:p,p_friends:false})).then(function(a){
    if(RK.g!==g||RK.p!==p) return;
    if(!a||!a.length){el.innerHTML=note("아직 기록이 없어요. 로그인한 사람끼리 한 판(2명 이상)이 순위에 들어가요.");return;}
    el.innerHTML='<table class="sheet"><thead><tr><th>#</th><th>이름</th><th>1등</th><th>판</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acc&&r.user_id===acc.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+esc(r.name)+'</td><td class="big">'+(+r.wins)+'</td><td class="num">'+(+r.games)+'</td><td class="num">'+Number(r.avg_rank).toFixed(1)+'</td></tr>';}).join("")+'</tbody></table>';
  },function(){if(RK.g===g)el.innerHTML=note("순위를 불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}

/* ── 시작: 계정 읽기, 출석 도장(하루 한 번, 서버가 날짜를 정함) ── */
function load(){
  if(NODB){paint();return;}
  N.account().then(function(a){
    acc=a;paint();if(!a) return;
    Promise.all([
      N.sb().then(function(c){return c.auth.getSession();}).then(function(r){var u=r.data.session.user;me.username=u.user_metadata&&u.user_metadata.username||(u.email||"").split("@")[0];},function(){}),
      rpc("profile_of",{uid:a.uid}).then(function(d){me.wins=d&&+d.wins||0;},function(){}),
      rpc("my_level").then(function(d){me.level=d&&d.level||a.level||0;},function(){}),
      rpc("is_admin").then(function(d){me.admin=d===true;},function(){}),
      rpc("quests").then(function(d){me.qleft=d&&Array.isArray(d.list)?d.list.filter(function(q){return !q.claimed&&(+q.cur||0)>=q.goal;}).length:0;},function(){})
    ]).then(paint);
    attend();
  });
}
var attKey=null;
function attend(){
  if(!acc||document.hidden) return;var k=acc.uid+":"+kst();if(attKey===k) return;attKey=k;
  rpc("attend").then(function(d){if(d&&d.new)say(d.bonus>0?"누적 출석 "+d.days+"일! +"+d.bonus+"P":"출석 "+d.days+"일째예요!");},function(){attKey=null;});
}
document.addEventListener("visibilitychange",function(){if(!document.hidden)setTimeout(attend,800);});
window.G3ACCT={
  init:function(opt){o=opt||{};box=document.createElement("div");box.className="g3aBar";box.addEventListener("click",click);
    if(o.mount)o.mount.parentNode.insertBefore(box,o.mount);load();},
  quest:openQuest,my:openMy,rank:openRank,login:openLogin,refresh:load
};
window.addEventListener("g3deco",function(){if(box){box._h="";paint();}});
})();
