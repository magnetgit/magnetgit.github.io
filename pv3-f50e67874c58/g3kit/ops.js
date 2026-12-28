/* 운영 기능: 공지·피드백 게시판, 의견·버그 보내기, 오류 정보 보내기(허락한 사람만).
   예전 라운지 요트 다이스에만 있던 것을 새 화면(첫 화면 + 모든 3D 게임)으로 옮겼습니다. 서버 자리는 그대로예요:
   게시판 = posts / post_list / votes 표와 feedback 저장소, 의견 = opinion_put2 + reports 저장소(운영자만 봄),
   오류 = err_put(허락은 라운지와 같은 yd-errok, 기기 번호 yd-eid). acct.js 가 불러 씁니다(G3ACCT._k 를 씀). */
(function(){
"use strict";
if(window.G3OPS) return;
var K=window.G3ACCT&&window.G3ACCT._k;if(!K) return;
var N=window.G3NET,esc=K.esc,note=K.note,pop=K.pop,rpc=K.rpc;
function say(t){K.say(t);}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function sb(){return N.sb();}
var TEST=!K.live();
function fmtD(s){var d=new Date(s),p=function(n){return String(n).padStart(2,"0");};return isNaN(d)?"":d.getFullYear()+"."+p(d.getMonth()+1)+"."+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes());}

/* ── 같이 보내는 정보: 게임 · 화면 · 버전 · 화면 크기 · 브라우저 종류 (계정·별명·채팅은 안 보냄) ── */
var GNAME={yacht:"요트 다이스",onecard:"원카드",darts:"다트",bowling:"볼링",golf:"골프",pool:"포켓볼",carom:"3구·4구",ludo:"루도",yut:"윷놀이",hockey:"에어하키",tabletennis:"탁구",freecell:"프리셀",spider:"스파이더",klondike:"클론다이크",crossword:"십자말풀이",omok:"오목",plane:"다락방 비행기",lounge:"첫 화면",zztest:"테스트"};
var SNAME={home:"첫 화면",lobby:"대기실",game:"게임 중",over:"결과 화면"};
function game(){return TEST?"zztest":(K.game()||"lounge");}
function screen(){try{var r=N.cur;if(!r||r.closed||!r.G)return "home";var p=r.G.phase;return p==="lobby"?"lobby":p==="over"?"over":"game";}catch(e){return "home";}}
function ver(){
  var v="";try{var s=document.querySelectorAll("script[src]");for(var i=0;i<s.length;i++){var m=/[?&]v=([0-9a-z-]{4,30})/i.exec(s[i].getAttribute("src"));if(m&&/game\.js|main\.js/.test(s[i].src)){v=m[1];break;}if(m&&!v)v=m[1];}}catch(e){}
  return (v||"g3").toLowerCase().replace(/[^0-9a-z-]/g,"").slice(0,30)||"g3xx";
}
function br(){
  var u=navigator.userAgent,b="기타",m;
  if(/KAKAOTALK/i.test(u))b="카카오톡";else if((m=/SamsungBrowser\/(\d+)/.exec(u)))b="삼성 인터넷 "+m[1];else if((m=/Whale\/(\d+)/.exec(u)))b="Whale "+m[1];
  else if((m=/Edg(?:e|A|iOS)?\/(\d+)/.exec(u)))b="Edge "+m[1];else if((m=/(?:Chrome|CriOS)\/(\d+)/.exec(u)))b="Chrome "+m[1];
  else if((m=/Firefox\/(\d+)/.exec(u)))b="Firefox "+m[1];else if((m=/Version\/(\d+).*Safari/.exec(u)))b="Safari "+m[1];
  return b+" · "+(/Android/.test(u)?"Android":/iPhone|iPad|iPod/.test(u)?"iOS":/Windows/.test(u)?"Windows":/Mac OS X/.test(u)?"Mac":/Linux/.test(u)?"Linux":"기타");
}
function dev(){var d=ls("yd-eid");if(!d||!/^[a-z0-9]{10}$/.test(d)){d=Array.from(crypto.getRandomValues(new Uint8Array(10)),function(b){return (b%36).toString(36);}).join("");ls("yd-eid",d);}return TEST?"zz"+d.slice(2):d;}
function meta(){return {p_game:game(),p_screen:screen(),p_ver:ver(),p_vw:innerWidth|0,p_vh:innerHeight|0,p_br:br()};}
function metaTxt(m){return (GNAME[m.p_game]||m.p_game)+" · "+(SNAME[m.p_screen]||m.p_screen)+" · 버전 "+m.p_ver+" · 화면 "+m.p_vw+"×"+m.p_vh+" · "+m.p_br;}

/* ── 사진: 브라우저에서 줄여(긴 쪽 1600px, JPEG) 올림 ── */
function shrink(file){
  return new Promise(function(ok,no){var url=URL.createObjectURL(file),i=new Image();
    i.onload=function(){var k=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),w=Math.max(1,Math.round(i.naturalWidth*k)),h=Math.max(1,Math.round(i.naturalHeight*k)),c=document.createElement("canvas");
      c.width=w;c.height=h;var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(i,0,0,w,h);URL.revokeObjectURL(url);c.toBlob(function(b){b?ok(b):no();},"image/jpeg",.85);};
    i.onerror=function(){URL.revokeObjectURL(url);no();};i.src=url;});
}
function fname(){return "u/"+Date.now().toString(36)+"-"+Array.from(crypto.getRandomValues(new Uint8Array(8)),function(b){return (b%36).toString(36);}).join("")+".jpg";}
function upload(bucket,files){
  return sb().then(function(c){var out=[];return files.reduce(function(p,f){return p.then(function(){var n=fname();
    return c.storage.from(bucket).upload(n,f.blob,{contentType:"image/jpeg",upsert:false}).then(function(r){if(r.error)throw r.error;out.push(bucket==="feedback"?c.storage.from(bucket).getPublicUrl(n).data.publicUrl:n);});});},Promise.resolve()).then(function(){return out;});});
}
function picker(box,files,max,onChange){
  var inp=box.querySelector("input[type=file]"),th=box.querySelector(".g3oThumbs");
  function draw(){th.innerHTML=files.map(function(f,i){return '<span class="g3oTh"><img src="'+f.url+'" alt="붙인 사진 '+(i+1)+'"><button type="button" data-rm="'+i+'" aria-label="빼기">×</button></span>';}).join("");
    box.querySelector(".g3oAdd").hidden=files.length>=max;if(onChange)onChange();}
  inp.onchange=function(){var list=[].slice.call(inp.files).filter(function(f){return /^image\//.test(f.type);});inp.value="";
    list.reduce(function(p,f){return p.then(function(){if(files.length>=max){say("사진은 "+max+"장까지 붙일 수 있어요.");return;}return shrink(f).then(function(b){files.push({blob:b,url:URL.createObjectURL(b)});},function(){say("이 사진은 열 수 없어요.");});});},Promise.resolve()).then(draw);};
  th.onclick=function(e){var b=e.target.closest("[data-rm]");if(!b)return;var f=files.splice(+b.dataset.rm,1)[0];if(f)URL.revokeObjectURL(f.url);draw();};
  draw();
}
var PICK='<div class="g3oPick"><div class="g3oThumbs"></div><label class="btn sm g3oAdd">사진 붙이기<input type="file" accept="image/*" multiple hidden></label></div>';
var SPAM={link:"링크나 사이트 주소는 올릴 수 없어요.",phone:"전화번호나 긴 숫자는 올릴 수 없어요.",abuse:"욕설이나 비속어가 있어서 올릴 수 없어요.",word:"광고로 보이는 말이 있어서 올릴 수 없어요.",fast:"글은 30초에 하나씩 올릴 수 있어요. 잠시 뒤에 다시 해 주세요.",daily:"오늘 올릴 수 있는 글(10개)을 다 썼어요. 내일 다시 올려 주세요.",dup:"같은 내용의 글이 이미 올라와 있어요."};
function spamWhy(raw){
  if(/(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|kr|io|me|xyz|top|co|ly|gg|site|shop|club|biz|info|link|app)([^a-z]|$)|open\.kakao|t\.me\/|discord\.gg)/i.test(raw))return "link";
  if(/01[016789][0-9]{7,8}/.test(raw.replace(/[\s.\-()]/g,""))||/[0-9]{9,}/.test(raw.replace(/[.\-]/g,"")))return "phone";
  return null;
}
function postErr(err){var m=String(err&&err.message||""),sp=/spam:(\w+)/.exec(m);return sp&&SPAM[sp[1]]?SPAM[sp[1]]:/too many/i.test(m)?"잠깐만요! 1분 뒤에 다시 올려 주세요.":/banned/.test(m)?"이용이 제한된 상태라 올릴 수 없어요.":"올리지 못했어요. 잠시 후 다시 해 주세요.";}
/* 로그인하지 않은 사람의 추천·글은 기기마다 익명 계정으로(라운지와 같음) */
function voter(){return sb().then(function(c){return c.auth.getSession().then(function(r){if(r.data&&r.data.session)return r.data.session.user.id;return c.auth.signInAnonymously().then(function(x){if(x.error)throw x.error;return x.data.user.id;});});});}

/* ── 의견·버그 보내기: 운영자만 보는 의견(관리 창 '의견' 탭), 원하면 피드백 게시판에 공개로 ── */
var OP={busy:false,last:0};
function openOpinion(pub){
  var m=meta(),files=[],acc=K.acc();
  var b=pop("의견·버그 보내기",'<p class="dim g3oP">불편한 점, 버그, 바라는 점을 적어 주세요. 운영자만 볼 수 있고 이름 없이 보내져요.</p>'+
    '<textarea class="g3oTa" maxlength="500" rows="5" placeholder="예: 볼링에서 공을 놓으면 가끔 화면이 멈춰요"></textarea>'+PICK+
    '<label class="g3oChk"><input type="checkbox" data-pub'+(pub?" checked":"")+'> 피드백 게시판에도 공개로 올리기 <small class="dim">(모두가 보고 추천할 수 있어요)</small></label>'+
    '<label class="g3oChk" data-anonrow hidden><input type="checkbox" data-anon> 게시판에 익명으로 쓰기</label>'+
    '<p class="dim g3oMeta"></p><p class="g3oMsg"></p><div class="row g3oRow"><button class="btn pri" data-send>보내기</button><button class="btn ghost" data-board>게시판 보기</button></div>');
  var ta=b.querySelector(".g3oTa"),msg=b.querySelector(".g3oMsg"),pubEl=b.querySelector("[data-pub]");
  function paint(){var p=pubEl.checked;b.querySelector("[data-anonrow]").hidden=!(p&&acc);b.querySelector(".g3oMeta").textContent="같이 보내는 정보: "+metaTxt(m)+(p?" (게시판 글 끝에 붙어요)":"");}
  pubEl.onchange=paint;picker(b,files,4,null);paint();setTimeout(function(){ta.focus();},30);
  b.querySelector("[data-board]").onclick=function(){openBoard("feedback");};
  b.querySelector("[data-send]").onclick=function(){
    if(OP.busy)return;var body=ta.value.trim(),p=pubEl.checked;
    if(body.length<2){msg.textContent="내용을 적어 주세요.";ta.focus();return;}
    if(TEST&&!N.Q.has("ops")){msg.textContent="테스트 화면에서는 보내지 않아요.";return;}
    if(Date.now()-OP.last<20000){msg.textContent="방금 보냈어요. 잠시 뒤에 다시 보내 주세요.";return;}
    if(p&&!K.me().admin){var w=spamWhy(body);if(w){msg.textContent=SPAM[w];return;}}
    OP.busy=true;msg.textContent=files.length?"사진 올리는 중…":"보내는 중…";
    var job;
    if(p) job=upload("feedback",files).then(function(urls){
        var row={board:"feedback",title:body.split("\n")[0].slice(0,40),body:(body+"\n\n(자동 정보: "+metaTxt(m)+")").slice(0,2000)};
        if(acc&&!b.querySelector("[data-anon]").checked)row.author=acc.uid;if(urls.length)row.images=urls;
        return sb().then(function(c){return c.from("posts").insert(row);}).then(function(r){if(r.error)throw r.error;return "pub";});});
    else job=upload("reports",files).then(function(paths){
        return rpc("opinion_put2",Object.assign({p_body:body.slice(0,500),p_images:paths.length?paths:null},m));});
    job.then(function(r){OP.busy=false;
      if(r==="pub"||r==="ok"){OP.last=Date.now();files.forEach(function(f){URL.revokeObjectURL(f.url);});say(r==="pub"?"피드백 게시판에 올렸어요. 고맙습니다!":"보냈어요. 고맙습니다!");K.close();}
      else msg.textContent=r==="busy"?"지금은 의견이 너무 많이 들어오고 있어요. 잠시 뒤에 다시 보내 주세요.":"보내지 못했어요. 내용을 확인해 주세요.";
    },function(e){OP.busy=false;msg.textContent=p?postErr(e):"보내지 못했어요. 잠시 뒤에 다시 해 주세요.";});
  };
}

/* ── 공지 · 피드백 게시판 (공지는 관리자만 씀, 피드백은 누구나 · 익명 가능, 추천/비추천은 한 사람 한 번) ── */
var BD={board:"notice",posts:[],mine:{},open:{},busy:false,write:false,seq:0};
var THUMB=function(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'+(d<0?' style="transform:scaleY(-1)"':'')+'><path d="M7 10v11H4V10zM7 10l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 17.7 21H7"/></svg>';};
function imgsOf(p){return Array.isArray(p.images)?p.images.filter(function(u){return typeof u==="string"&&/^https:\/\/[a-z0-9.-]+\/storage\/v1\/object\/public\/feedback\/u\//.test(u)&&!/[<>"' ]/.test(u);}).slice(0,4):[];}
function openBoard(which){
  if(which)BD.board=which;BD.write=false;BD.open={};
  var b=pop("공지 · 게시판",'<div class="g3mTabs"></div><div class="g3oBoard"></div>');
  b.classList.add("g3m");b.parentNode.classList.add("g3mPop");
  b.querySelector(".g3mTabs").onclick=function(e){if(e.target.closest("[data-bd-w]")){BD.write=true;load(b);return;}var t=e.target.closest("[data-bd]");if(!t)return;BD.board=t.dataset.bd;BD.write=false;BD.open={};load(b);};
  b.querySelector(".g3oBoard").onclick=function(e){act(e,b);};
  load(b);
}
function head(b){
  var adm=K.me().admin,canW=BD.board==="feedback"||adm;
  b.querySelector(".g3mTabs").innerHTML=[["notice","공지"],["feedback","피드백"]].map(function(t){return '<button class="btn sm'+(BD.board===t[0]?" on":"")+'" data-bd="'+t[0]+'">'+t[1]+'</button>';}).join("")+
    (canW&&!BD.write?'<button class="btn sm g3oW" data-bd-w>'+(BD.board==="notice"?"공지 쓰기":"글쓰기")+'</button>':'');
}
function load(b){
  var seq=++BD.seq,box=b.querySelector(".g3oBoard"),bd=BD.board;head(b);
  if(BD.write){drawWrite(b);return;}
  box.innerHTML=note("불러오는 중…");
  sb().then(function(c){return c.from("post_list").select("*").eq("board",bd).order("created_at",{ascending:false}).limit(50).then(function(r){if(r.error)throw r.error;BD.posts=r.data||[];BD.mine={};
    return c.auth.getSession().then(function(s){var me=s.data&&s.data.session&&s.data.session.user.id;if(!me||!BD.posts.length)return;
      return c.from("votes").select("post_id,value").eq("voter",me).in("post_id",BD.posts.map(function(p){return p.id;})).then(function(v){(v.data||[]).forEach(function(x){BD.mine[x.post_id]=x.value;});});});});})
  .then(function(){if(seq===BD.seq&&box.isConnected){draw(b);if(bd==="notice"&&BD.posts[0])ls("g3-news-seen",String(BD.posts[0].id));K.repaint();}},
    function(){if(seq===BD.seq&&box.isConnected)box.innerHTML=note("게시판을 불러오지 못했어요. 잠시 후 다시 해 주세요.");});
}
function draw(b){
  var box=b.querySelector(".g3oBoard"),acc=K.acc(),adm=K.me().admin;
  if(!BD.posts.length){box.innerHTML=note(BD.board==="notice"?"아직 공지가 없어요.":"아직 피드백이 없어요. 첫 글을 남겨 주세요!");return;}
  box.innerHTML='<p class="dim g3mNote">'+(BD.board==="notice"?"운영자가 올리는 공지예요.":"불편한 점이나 바라는 기능을 남겨 주세요. 로그인하지 않아도, 익명으로도 쓸 수 있어요.")+'</p><ul class="g3mL">'+BD.posts.map(function(p){
    var my=BD.mine[p.id]||0,open=!!BD.open[p.id]||(BD.board==="notice"&&BD.posts[0]===p&&BD.open[p.id]!==false),im=imgsOf(p),del=adm||(acc&&p.author===acc.uid);
    return '<li data-id="'+p.id+'"><button class="g3oT" data-act="toggle" aria-expanded="'+open+'"><b>'+esc(p.title)+'</b><span class="g3mD">'+esc(p.author_name||"")+' · '+fmtD(p.created_at)+(im.length?' · 사진 '+im.length:'')+'</span></button>'+
      (open?'<div class="g3mTxt">'+esc(p.body)+'</div>'+(im.length?'<div class="g3mImgs">'+im.map(function(u){return '<a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="첨부 사진" loading="lazy"></a>';}).join("")+'</div>':''):'')+
      '<div class="g3mActs"><button class="g3oV'+(my===1?" on":"")+'" data-act="vote" data-v="1" aria-pressed="'+(my===1)+'" title="추천">'+THUMB(1)+'<b>'+(+p.up||0)+'</b></button><button class="g3oV'+(my===-1?" on":"")+'" data-act="vote" data-v="-1" aria-pressed="'+(my===-1)+'" title="비추천">'+THUMB(-1)+'<b>'+(+p.down||0)+'</b></button>'+
      (del?'<button class="btn sm ghost" data-act="del">삭제</button>':'')+(p.board==="feedback"&&window.G3REP?'<button class="btn sm ghost" data-act="report">신고</button>':'')+'</div></li>';
  }).join("")+'</ul>';
}
function drawWrite(b){
  var box=b.querySelector(".g3oBoard"),acc=K.acc(),nt=BD.board==="notice",files=[];
  if(!nt){openOpinion(true);return;}   /* 피드백 글쓰기 = 의견 보내기(공개로) 와 같은 양식 */
  box.innerHTML='<input class="g3oIn" maxlength="60" placeholder="제목"><textarea class="g3oTa" maxlength="2000" rows="7" placeholder="내용"></textarea>'+PICK+
    '<p class="g3oMsg"></p><div class="row g3oRow"><button class="btn pri" data-act="post">올리기</button><button class="btn ghost" data-act="cancel">취소</button></div>';
  picker(box,files,4,null);BD.files=files;setTimeout(function(){var i=box.querySelector(".g3oIn");if(i)i.focus();},30);
}
function act(e,b){
  var t=e.target.closest("[data-act],[data-bd-w]");if(!t)return;
  if(t.hasAttribute("data-bd-w")){BD.write=true;load(b);return;}
  var a=t.dataset.act,box=b.querySelector(".g3oBoard");
  if(a==="cancel"){BD.write=false;load(b);return;}
  if(a==="post"){
    if(BD.busy)return;var ti=box.querySelector(".g3oIn").value.trim(),bo=box.querySelector(".g3oTa").value.trim(),msg=box.querySelector(".g3oMsg"),acc=K.acc();
    if(!ti){msg.textContent="제목을 적어 주세요.";return;}if(!bo){msg.textContent="내용을 적어 주세요.";return;}
    BD.busy=true;msg.textContent=BD.files.length?"사진 올리는 중…":"올리는 중…";
    upload("feedback",BD.files).then(function(urls){var row={board:BD.board,title:ti.slice(0,60),body:bo.slice(0,2000),author:acc&&acc.uid};if(urls.length)row.images=urls;
      return sb().then(function(c){return c.from("posts").insert(row);}).then(function(r){if(r.error)throw r.error;});})
    .then(function(){BD.busy=false;BD.write=false;say(BD.board==="notice"?"공지를 올렸어요.":"글을 올렸어요.");load(b);},function(er){BD.busy=false;msg.textContent=postErr(er);});
    return;
  }
  var li=t.closest("li[data-id]");if(!li)return;var id=+li.dataset.id,p=BD.posts.filter(function(x){return x.id===id;})[0];if(!p)return;
  if(a==="toggle"){var first=BD.board==="notice"&&BD.posts[0]===p,cur=!!BD.open[id]||(first&&BD.open[id]!==false);BD.open[id]=!cur;draw(b);return;}
  if(a==="report"){window.G3REP.open({uid:p.author||null,name:"게시글: "+p.title,ctx:"제목: "+p.title+"\n내용: "+String(p.body||"").slice(0,800)});return;}
  if(a==="del"){
    if(t.dataset.arm!=="1"){t.dataset.arm="1";t.textContent="한 번 더 누르면 지워요";t.classList.add("pri");return;}
    sb().then(function(c){return c.from("posts").delete().eq("id",id);}).then(function(r){if(r.error)throw r.error;BD.posts=BD.posts.filter(function(x){return x.id!==id;});draw(b);say("글을 지웠어요.");},function(){say("지우지 못했어요.");});
    return;
  }
  if(a==="vote"){
    if(BD.busy)return;BD.busy=true;
    var v=+t.dataset.v,cur2=BD.mine[id]||0,next=cur2===v?0:v,old={up:p.up,down:p.down,cur:cur2};
    if(cur2===1)p.up--;if(cur2===-1)p.down--;if(next===1)p.up++;if(next===-1)p.down++;BD.mine[id]=next;draw(b);
    voter().then(function(me){return sb().then(function(c){
      return next===0?c.from("votes").delete().eq("post_id",id).eq("voter",me):cur2===0?c.from("votes").insert({post_id:id,value:next}):c.from("votes").update({value:next}).eq("post_id",id).eq("voter",me);});})
    .then(function(r){if(r&&r.error)throw r.error;BD.busy=false;})
    .catch(function(){BD.busy=false;p.up=old.up;p.down=old.down;BD.mine[id]=old.cur;draw(b);say("반영하지 못했어요. 잠시 후 다시 눌러 주세요.");});
  }
}
/* 새 공지가 있으면 계정 줄의 '게시판'에 점 표시 */
var NEWS={id:null};
function newsCheck(){
  sb().then(function(c){return c.from("post_list").select("id").eq("board","notice").order("created_at",{ascending:false}).limit(1);}).then(function(r){
    var p=r&&r.data&&r.data[0];NEWS.id=p?String(p.id):null;K.repaint();},function(){});
}
function hasNews(){return !!NEWS.id&&ls("g3-news-seen")!==NEWS.id;}

/* ── 오류 정보 보내기: 처음 한 번 묻고(첫 화면에서), 허락한 사람 것만 보냄. 계정·별명·채팅·방 코드는 지움 ── */
var ERR={n:0,seen:{},q:[]};
function clean(s){
  return String(s==null?"":s).replace(/(https?:\/\/[^\s)?#]+)[?#][^\s):]*/g,"$1").replace(/https?:\/\/[^\/\s]+/g,"")
    .replace(/[ᄀ-ᇿ㄰-㆏가-힯]+/g,"□").replace(/(["'`])((?:(?!\1).){0,200})\1/g,function(m,q,x){return /^[A-Za-z0-9_$.\-]{1,40}$/.test(x)?m:q+"…"+q;});
}
function errPut(msg,src,stack,o){
  try{
    if(ERR.n>=5)return;msg=clean(msg).slice(0,300).trim();src=clean(src).slice(0,200);
    if(!msg||(/^Script error\.?$/i.test(msg)&&!/\d/.test(src)))return;
    var k=msg+"|"+src;if(ERR.seen[k])return;ERR.seen[k]=1;ERR.n++;
    o=o||{};ERR.q.push({p_game:o.game||game(),p_screen:o.screen||screen(),p_ver:o.ver||ver(),p_msg:msg,p_src:src||null,p_stack:clean(stack).split("\n").slice(0,6).map(function(x){return x.trim();}).join("\n").slice(0,600)||null,p_vw:innerWidth|0,p_vh:innerHeight|0,p_br:br(),p_dev:dev()});
    errFlush();
  }catch(e){}
}
function errFlush(){
  if(!ERR.q.length)return;var ok=ls("yd-errok");
  if(ok==="off"||(TEST&&!N.Q.has("ops"))){ERR.q.length=0;return;}if(ok!=="on")return;
  var q=ERR.q.splice(0);sb().then(function(c){q.forEach(function(r){c.rpc("err_put",r).then(null,function(){});});},function(){});
}
window.addEventListener("error",function(e){if(e&&e.message)errPut(e.message,(e.filename||"")+":"+(e.lineno||0)+":"+(e.colno||0),e.error&&e.error.stack);});
window.addEventListener("unhandledrejection",function(e){
  var r=e&&e.reason;if(r instanceof Error){if(r.name!=="AbortError")errPut(r.name+": "+r.message,"",r.stack);return;}
  /* Error 가 아닌 것으로 거절된 약속(글자·물건)도 남김. 예전에는 버려서 원인을 몰랐음 */
  if(r==null)return;var t;try{t=typeof r==="string"?r:r.message||r.error_description||JSON.stringify(r);}catch(x){t=String(r);}
  errPut("Unhandled rejection: "+String(t).slice(0,200),"","");
});
/* ── 갑자기 튕기거나 화면이 나가는 경우 ──
   1) 그래픽 장치(WebGL)가 끊김: 그래픽 메모리 부족·드라이버 재시작. 캔버스에서 나는 일이라 window 에서 먼저(capture) 받음
   2) 판 도중 페이지가 정상적으로 닫히지 않고 끝남(탭 충돌·메모리 부족·브라우저 강제 종료): 판 중에는 몇 초마다 표시를 남기고,
      정상적으로 닫히면(pagehide) 지움. 다음에 열 때 표시가 남아 있으면 그때 기록(다음 방문 때 보내짐)
   3) 방 연결이 끊겨 첫 화면으로 나가짐: net.js 가 G3OPS.err 로 알려 줌 */
window.addEventListener("webglcontextlost",function(e){
  var t=e&&e.target,id=t&&t.id?"#"+t.id:"canvas";errPut("WebGL context lost","webglcontextlost "+id+" "+(document.hidden?"hidden":"visible"),"");
  /* 브라우저가 그래픽을 6초 안에 돌려주지 않으면 화면이 까만 채로 멈추므로 새로고침을 안내 */
  if(t&&!t._g3lost){t._g3lost=1;setTimeout(function(){if(t._g3lost)glBar();},6000);}
},true);
window.addEventListener("webglcontextrestored",function(e){var t=e&&e.target;if(t)t._g3lost=0;var b=document.getElementById("g3glBar");if(b)b.remove();
  /* 움직임이 없을 때는 안 그리는 게임(십자말풀이 등)은 돌아와도 빈 화면으로 남음 → 크기가 바뀐 것처럼 알려 다시 그리게 함 */
  setTimeout(function(){try{window.dispatchEvent(new Event("resize"));}catch(x){}},60);
},true);
function glBar(){
  if(document.getElementById("g3glBar"))return;errPut("WebGL context not restored","webglcontextlost no-restore","");
  var d=document.createElement("div");d.id="g3glBar";d.setAttribute("role","alert");
  d.style.cssText="position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:2147483000;display:flex;gap:8px;align-items:center;max-width:94vw;padding:8px 10px 8px 14px;border-radius:14px;background:#2a1f16;color:#fff3e0;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 6px 20px #000a";
  d.innerHTML='<span>화면(그래픽)이 끊겼어요. 새로고침하면 다시 그려요.</span><button type="button" style="font:inherit;border:0;border-radius:10px;padding:6px 12px;background:#f2b63c;color:#221a05;cursor:pointer">새로고침</button>';
  d.querySelector("button").onclick=function(){location.reload();};document.body.appendChild(d);
}
window.addEventListener("webglcontextcreationerror",function(e){errPut("WebGL context creation error: "+String(e&&e.statusMessage||"").slice(0,120),"webglcontextcreationerror","");},true);
var ALIVE="g3-alive",aliveOn=false,gone=false;   /* gone: 정상적으로 닫히는 중(pagehide 뒤에 오는 visibilitychange 가 표시를 다시 쓰지 않게) */
function aliveTick(){
  try{
    if(gone||(TEST&&!N.Q.has("ops")))return;
    var sc=screen();
    if(sc==="game"){aliveOn=true;ls(ALIVE,JSON.stringify({g:game(),v:ver(),t:Date.now(),h:document.hidden?1:0,w:innerWidth|0}));}
    else if(aliveOn){aliveOn=false;localStorage.removeItem(ALIVE);}
  }catch(e){}
}
function aliveCheck(again){
  try{
    var d=JSON.parse(ls(ALIVE)||"null");
    /* 표시가 10초 안에 고쳐졌으면 다른 탭에서 판이 진행 중일 수 있음(3초마다 고침). 8초 뒤 다시 봐서 그대로면(충돌 직후 새로고침) 기록 */
    if(d&&d.t&&Date.now()-d.t<10e3){if(!again){var t0=d.t;setTimeout(function(){var e=null;try{e=JSON.parse(ls(ALIVE)||"null");}catch(x){}if(e&&e.t===t0&&!aliveOn)aliveCheck(true);},8000);}if(!again)return;}
    localStorage.removeItem(ALIVE);
    if(!d||!d.g||!(Date.now()-d.t<30*60e3))return;
    errPut(d.h?"Page ended during a game while in background (closed by system or browser)":"Page ended abnormally during a game (tab crash, out of memory or forced close)",
      "abnormal-end previous visit","",{game:String(d.g).slice(0,12),screen:"game",ver:String(d.v||"").slice(0,30)||undefined});
  }catch(e){}
}
aliveCheck();setInterval(aliveTick,3000);
document.addEventListener("visibilitychange",aliveTick);
window.addEventListener("pagehide",function(){gone=true;aliveOn=false;try{localStorage.removeItem(ALIVE);}catch(e){}});
window.addEventListener("pageshow",function(e){if(e&&e.persisted){gone=false;aliveTick();}});   /* 뒤로 가기로 되살아난 페이지 */
function errOk(on){ls("yd-errok",on?"on":"off");var a=document.getElementById("g3oAsk");if(a)a.remove();if(!on)ERR.q.length=0;else errFlush();say(on?"고마워요! 오류가 나면 익명으로 보낼게요.":"오류 정보를 보내지 않아요. 마이페이지에서 바꿀 수 있어요.");}
function errAsk(mount){
  if(ls("yd-errok")||!mount||document.getElementById("g3oAsk"))return;
  var d=document.createElement("div");d.id="g3oAsk";d.className="g3oAsk";d.setAttribute("role","region");d.setAttribute("aria-label","오류 정보 보내기 묻기");
  d.innerHTML='<b>오류가 나면 오류 정보를 익명으로 보내도 될까요?</b><span class="dim">오류 내용·위치, 버전, 화면 크기, 브라우저 종류만 보내요. 계정·별명·채팅은 보내지 않아요.</span><span class="g3oAskB"><button class="btn sm pri" data-ok="1">보낼게요</button><button class="btn sm ghost" data-ok="0">안 보낼게요</button></span>';
  d.onclick=function(e){var b=e.target.closest("[data-ok]");if(b)errOk(b.dataset.ok==="1");};
  mount.parentNode.insertBefore(d,mount.nextSibling);
}

window.G3OPS={opinion:function(){openOpinion(false);},board:openBoard,hasNews:hasNews,errOk:errOk,errState:function(){return ls("yd-errok");},
  /* 게임이 스스로 알게 된 문제(예: 방 연결이 끊겨 나가짐). msg 는 영어로(한글은 지워짐) */
  err:function(msg,src){errPut(msg,src||"","");},
  start:function(o){newsCheck();setInterval(newsCheck,10*60e3);if(o&&o.ask)errAsk(o.mount);}};
})();
