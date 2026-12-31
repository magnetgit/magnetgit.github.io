/* 견습 냥법사의 할로윈 밤 · 판 밖의 성장(별가루·견습 등급·고양이/맵 해금·조합 도감)과 그 화면 조각. window.MM
   로그인한 사람만 남습니다(다른 게임과 같음). 손님·친구 링크·?nodb 는 기본 고양이 둘과 호박밭만, 판이 끝나도 남지 않아요.
   서버: mage_prog_get() / mage_run_end(...) (_sql/mage/mage-1-prog.sql, 수한님 승인 뒤 실행).
   서버 함수가 아직 없으면(미리보기) 로그인한 계정 번호별로 이 기기에 임시로 남깁니다. ?allcats 는 시험용으로 모두 엶. */
(function(){
"use strict";
var K=window.SV,N=window.G3NET,Q=N.Q,ALL=Q.has("allcats");
var P={dust:0,wins:[0,0,0,0],dex:[],lore:[],best:0,runs:0},who=null,mode="guest",sess={},sessL={};   /* mode: guest | server | local */
function lsKey(){return "mage-prog:"+who;}
function norm(o){o=o||{};return {dust:+o.dust||0,wins:[0,1,2,3].map(function(i){return +((o.wins||[])[i])||0;}),dex:(o.dex||[]).map(Number).filter(function(x){return x>=0&&x<K.RC.length;}),lore:(o.lore||[]).map(Number).filter(function(x){return x>=0&&x<8;}),best:+o.best||0,runs:+o.runs||0};}
function init(acct,nodb){
  who=acct&&acct.uid||null;P=norm();sess={};sessL={};
  if(!who||nodb){mode="guest";return Promise.resolve(P);}
  return N.sb().then(function(c){return c.rpc("mage_prog_get");}).then(function(r){
    if(r&&!r.error&&r.data){mode="server";P=norm(r.data);return P;}
    throw 0;
  }).catch(function(){
    mode="local";try{P=norm(JSON.parse(localStorage.getItem(lsKey())||"{}"));}catch(e){P=norm();}return P;
  });
}
function rank(){return K.rankOf(P.dust);}
function catOpen(i){var c=K.CATS[i];return !!c&&(ALL||!c.un||(mode!=="guest"&&rank()>=c.un));}
function catLock(i){var c=K.CATS[i];return mode==="guest"?"로그인하고 견습 등급 "+c.un+" 되면 열려요":"견습 등급 "+c.un+" 되면 열려요";}
function mapOpen(i){var m=K.MAPS[i];if(!m)return false;if(ALL||(m.un.win<0&&m.un.rank<=1))return true;if(mode==="guest")return false;return (m.un.win>=0&&P.wins[m.un.win]>0)||rank()>=m.un.rank;}
function mapLock(i){var m=K.MAPS[i];return (mode==="guest"?"로그인하고 ":"")+"'"+K.MAPS[m.un.win].n+"' 이기기 또는 견습 등급 "+m.un.rank;}
function discover(ri){if(P.dex.indexOf(ri)<0&&!sess[ri]){sess[ri]=1;return true;}return false;}
function lore(pg){if(pg==null)return false;if(P.lore.indexOf(pg)<0&&!sessL[pg]){sessL[pg]=1;return true;}return false;}
function known(ri){return P.dex.indexOf(ri)>=0||!!sess[ri];}
/* 판이 끝나면: {score, map, win, made:[레시피 번호], t} → 얻은 것 */
function runEnd(r){
  var before=rank(),catsB=K.CATS.map(function(_,i){return catOpen(i);}),mapsB=K.MAPS.map(function(_,i){return mapOpen(i);});
  var gain=Math.max(0,Math.min(400,Math.floor((r.score||0)/5)));
  var newDex=(r.made||[]).filter(function(x,i,a){return a.indexOf(x)===i&&P.dex.indexOf(x)<0;});
  if(mode==="guest")return Promise.resolve({saved:false,gain:gain,newDex:newDex,rankUp:0,cats:[],maps:[]});
  P.dust+=gain;P.runs++;P.best=Math.max(P.best,r.score||0);if(r.win)P.wins[r.map]=(P.wins[r.map]||0)+1;
  newDex.forEach(function(x){P.dex.push(x);});
  var newLore=Object.keys(sessL).map(Number).filter(function(x){return P.lore.indexOf(x)<0;});newLore.forEach(function(x){P.lore.push(x);});
  var out=function(){return {saved:true,gain:gain,newDex:newDex,rankUp:rank()>before?rank():0,
    cats:K.CATS.map(function(c,i){return !catsB[i]&&catOpen(i)?c.n:null;}).filter(Boolean),
    maps:K.MAPS.map(function(m,i){return !mapsB[i]&&mapOpen(i)?m.n:null;}).filter(Boolean)};};
  if(mode==="local"){try{localStorage.setItem(lsKey(),JSON.stringify(P));}catch(e){}return Promise.resolve(out());}
  return N.sb().then(function(c){return c.rpc("mage_run_end",{p_score:Math.round(r.score||0),p_map:r.map|0,p_win:!!r.win,p_made:newDex,p_lore:newLore,p_t:Math.round(r.t||0)});})
    .then(function(x){if(x&&!x.error&&x.data)P=norm(x.data);return out();},function(){return out();});
}

/* ── 화면 조각 ── */
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function bars(c){
  var elb=0,elc=1;Object.keys(c.elb||{}).forEach(function(k){elb=Math.max(elb,c.elb[k]);});Object.keys(c.elc||{}).forEach(function(k){elc=Math.min(elc,c.elc[k]);});
  var rl=c.role;var v=[["체력",((c.hp||0)+(c.nine?30:0)+(rl==="tank"?30:rl==="melee"?10:0))/70+.25],["속도",.5+((c.spd||0))*3],["마법 힘",.35+(c.dmg||0)*3+elb*2+(1-elc)*2+(rl==="melee"||rl==="range"?.25:0)],["단단함",.3+(1-(c.arm||1))*3.5+(c.regen||0)*.6+(rl==="tank"?.3:0)],["치유",rl==="heal"?.9:(c.regen?.4:.1)],["줍기",.35+(c.pick||0)*1.8]];
  return v.map(function(x){var w=Math.max(.12,Math.min(1,x[1]));return '<div class="sb"><span>'+x[0]+'</span><i><b style="width:'+Math.round(w*100)+'%"></b></i></div>';}).join("");
}
/* 고양이 그림: 노트북 그림(card/<번호>.webp → vn/<번호>-<표정>.webp)이 있으면 그것, 없으면 코드 그림. 잠긴 고양이는 실루엣(CSS) */
var CIV="?v=1221-mge",CIMISS={};
function catPic(i,e,size){var c=K.CATS[i],S=window.MSTORY,svg=S?S.face(c.look,e,size):"";
  if(S&&S.noImg)return svg;
  var srcs=["../assets/mage/card/"+i+".webp"+CIV,"../assets/mage/vn/"+i+"-"+e+".webp"+CIV,"../assets/mage/vn/"+i+"-n.webp"+CIV].filter(function(u){return !CIMISS[u];});
  if(!srcs.length)return svg;
  return svg+'<img class="catI" alt="" loading="lazy" decoding="async" src="'+srcs[0]+'" data-next="'+srcs.slice(1).join("|")+'">';}
document.addEventListener("load",function(ev){var im=ev.target;if(im&&im.classList&&im.classList.contains("catI"))im.parentNode.classList.add("hasI");},true);
document.addEventListener("error",function(ev){var im=ev.target;if(!im||!im.classList||!im.classList.contains("catI"))return;
  CIMISS[im.getAttribute("src")]=1;var n=(im.getAttribute("data-next")||"").split("|").filter(function(u){return u&&!CIMISS[u];});
  if(n.length){im.setAttribute("data-next",n.slice(1).join("|"));im.src=n[0];}else im.remove();},true);
function catCard(i,sel,attr){
  var c=K.CATS[i],S=window.MSTORY,open=catOpen(i),R=K.ROLE[c.role];
  return '<button class="cc'+(sel===i?" on":"")+(open?"":" lock")+'" data-'+attr+'="'+i+'"'+(open?"":' aria-disabled="true"')+' title="'+esc(c.n+" · "+c.br)+'">'+
    '<span class="ccPic" style="--fur:'+c.look.fur+'">'+catPic(i,"n",64)+(open?"":'<span class="lk">🔒</span>')+'</span>'+
    '<b class="ccN">'+esc(c.n)+'</b><small class="ccB">'+esc(c.br)+'</small>'+
    '<span class="ccR r-'+c.role+'">'+R.ic+'<span class="ccS">칸 '+(c.slots||K.MAXW)+'</span></span>'+
    (open?"":'<small class="ccU">'+esc(lockShort(i))+'</small>')+'</button>';
}
function lockShort(i){var c=K.CATS[i];return c.un?"등급 "+c.un:"잠김";}
function catDetail(i){
  var c=K.CATS[i],S=window.MSTORY,pr=S&&S.PERS[i],sp=K.SP[c.w],el=K.EL[c.el],open=catOpen(i),R=K.ROLE[c.role];
  return '<div class="cdH"><span class="cdPic'+(open?"":" lk")+'" style="--fur:'+c.look.fur+'">'+catPic(i,"h",96)+'</span>'+
    '<div class="cdT"><b>'+esc(c.n)+' <small>'+esc(c.br)+'</small></b><span class="ty">'+esc(pr?pr.ty:c.tr)+'</span>'+
    '<span class="cdChips"><span class="chip r-'+c.role+'">'+R.ic+' '+esc(R.n)+'</span><span class="chip">마법 칸 '+(c.slots||K.MAXW)+'</span></span>'+
    (pr?'<small class="qt">"'+esc(pr.say)+'"</small>':"")+'</div></div>'+
    '<dl class="cdL"><dt>시작 마법</dt><dd>'+el.ic+' '+esc(sp.n)+'</dd>'+
    '<dt>특성</dt><dd><em>'+esc(c.tr)+'</em> · '+esc(c.td)+'</dd>'+
    '<dt>역할</dt><dd>'+esc(R.d)+'</dd>'+
    '<dt>잘 맞는 마법</dt><dd>'+el.ic+' '+esc(el.n)+' 속성 피해 +15% · <em>'+esc(K.AFF[c.af].n)+'</em>: '+esc(K.AFF[c.af].d)+'</dd>'+
    '<dt>기본 공격</dt><dd>'+el.ic+' 기본 마법탄 (칸 안 차지)</dd></dl>'+
    '<div class="sbs">'+bars(c)+'</div>'+
    (open?"":'<p class="un">🔒 '+esc(catLock(i))+'</p>');
}
function catCards(sel,attr){
  sel=sel|0;
  return '<div class="ccBox"><div class="ccW"><div class="ccs">'+K.CATS.map(function(_,i){return catCard(i,sel,attr);}).join("")+'</div><div class="ccD" data-sel="'+sel+'">'+catDetail(sel)+'</div></div></div>';
}
/* 잠긴 고양이를 누르면 고르지는 않고 자세히 칸에 보여 줌 */
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".cc");if(!b)return;var w=b.closest(".ccW");if(!w)return;
  var at=[].filter.call(b.attributes,function(a){return /^data-/.test(a.name);})[0];if(!at)return;var i=+at.value;
  var d=w.querySelector(".ccD");if(d){d.innerHTML=catDetail(i);d.dataset.sel=i;}
  [].forEach.call(w.querySelectorAll(".cc.peek"),function(x){x.classList.remove("peek");});if(b.getAttribute("aria-disabled"))b.classList.add("peek");});
function mapCards(sel,attr){
  var S=window.MSTORY;
  return '<div class="mcs">'+K.MAPS.map(function(m,i){var open=mapOpen(i);return '<button class="mc m'+i+(sel===i?" on":"")+(open?"":" lock")+'" data-'+attr+'="'+i+'"'+(open?"":' aria-disabled="true"')+'><b>'+(open?"":"🔒 ")+esc(m.n)+'</b><small>'+esc(open?(S?S.MAP1[i]:m.d):mapLock(i))+'</small>'+(P.wins[i]?'<span class="wn">이김 '+P.wins[i]+'</span>':"")+'</button>';}).join("")+'</div>';
}
function tierTag(t){var T=K.TIER[t];return '<span class="tier t'+t+'" style="--tc:'+T.c+'">'+T.n+'</span>';}
function elTag(a){return a.map(function(e){return K.EL[e].ic;}).join("");}
function dexHTML(W,h){
  var n=K.RC.filter(function(_,i){return known(i);}).length,vis=K.RC.filter(function(r,i){return !r.hid||known(i);}).length;
  var head='<p class="dim">조합 도감 '+n+'/'+vis+(mode==="guest"?" · 로그인하면 찾은 조합이 남아요":mode==="local"?" · 미리보기라 이 기기에만 남아요":"")+'</p>';
  var hidN=K.RC.filter(function(r,i){return r.hid&&!known(i);}).length;
  W=W||null;var byT={};
  K.RC.forEach(function(r,i){var o=K.SP[r.o],k=known(i);if(r.hid&&!k)return;
    var can=W&&W[r.a]>=K.mixLv(h||{cat:0},r.a)&&W[r.b]>=K.mixLv(h||{cat:0},r.b),ing=function(x){var q=K.SP[x];return elTag(q.el)+" "+esc(q.n)+' <u class="dim">Lv'+K.mixLv(h||{cat:0},x)+'</u>'+(W&&W[x]?' <i class="cn">✔</i>':'');};
    (byT[o.tier]=byT[o.tier]||[]).push('<div class="dx'+(k?"":" q")+(can?" can":"")+'" style="--tc:'+K.TIER[o.tier].c+'" data-tip="'+esc(k?o.n+" · "+K.TIER[o.tier].n+"|"+o.d+(o.rd?"|"+o.rd:""):"❔ ??? · "+K.TIER[o.tier].n+"|처음 만드는 조합이라 아직 몰라요")+'"><b>'+(k?elTag(o.el)+" "+esc(o.n):"❔ ???")+'</b><span class="ing">'+ing(r.a)+' + '+ing(r.b)+'</span>'+(can?'<span class="cn">지금 가진 재료로 만들 수 있어요</span>':'')+'<small>'+(k?esc(o.d):"두 재료를 적힌 레벨까지 키워 섞어 보세요")+'</small></div>');});
  var rows=Object.keys(byT).sort(function(x,y){return x-y;}).map(function(t){return '<h3 class="dxT" style="--tc:'+K.TIER[t].c+'">'+K.TIER[t].n+'</h3><div class="dxs">'+byT[t].join("")+'</div>';}).join("");
  var base='<h2>일반 마법 15종</h2><div class="dxb">'+Object.keys(K.SP).filter(function(k){return K.SP[k].tier===0&&!K.SP[k].base;}).map(function(k){var s=K.SP[k];return '<span title="'+esc(s.d)+'">'+elTag(s.el)+" "+esc(s.n)+'</span>';}).join("")+'</div>';
  return head+rows+(hidN?'<p class="dim">아직 찾지 못한 숨은 조합이 '+hidN+'개 있어요. 높은 등급 마법끼리 섞어 보세요.</p>':"")+base+'<p class="dim">같은 속성 둘 → 고급 · 다른 속성 둘 → 희귀 · 고급 + 같은 속성 하나 → 영웅 · 영웅 둘 → 전설 · 그 위로 신화·고대·천상·태초·초월까지. 조합하면 재료 마법은 사라지고 한 칸만 차지해요. 마법 칸 수는 고양이마다 정해져 있어요. 재료에 필요한 레벨은 일반 Lv3, 고급 Lv2, 희귀부터 Lv1 이에요(슈크림은 1 낮아요). 조합하면 새 마법 카드를 한 번 더 골라요. 칸이 꽉 차도 새 마법 카드를 고르면 가진 마법 하나와 바꿀 수 있어요.</p>';
}
function profHTML(){
  var r=rank(),need=K.rankNeed(r+1);
  if(mode==="guest")return '<p class="dim">손님은 기본 고양이 둘과 호박밭으로 놀 수 있어요. 로그인하면 별가루가 쌓여 견습 등급이 오르고, 고양이와 맵이 열려요.</p>';
  return '<p class="dim">견습 등급 <b>'+r+'</b> · 별가루 '+P.dust+(r<30?' / 다음 등급 '+need:"")+' · 가장 높은 점수 '+P.best+(mode==="local"?' · 미리보기라 이 기기에만 남아요':"")+'</p>';
}
window.MM={init:init,rank:rank,catOpen:catOpen,catLock:catLock,mapOpen:mapOpen,mapLock:mapLock,discover:discover,known:known,lore:lore,runEnd:runEnd,
  catCards:catCards,mapCards:mapCards,dexHTML:dexHTML,profHTML:profHTML,tierTag:tierTag,elTag:elTag,mode:function(){return mode;},state:function(){return P;}};
})();
