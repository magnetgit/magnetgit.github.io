/* 라운지 주간 랭킹 · 시즌 (서버 lounge_board · lounge_claim, SQL _sql/lounge/g3-21-lounge-season.sql).
   acct.js 의 '순위' 창 맨 위 [주간 랭킹 | 시즌 | 게임별] 에서 앞의 둘을 그리고, 출석 뒤에 새 보상을 알려 줍니다.
   점수: 모든 게임을 합친 온라인 대전(로그인한 사람 2명 이상) 한 판에 1점, 1등이면 2점 더. 숫자(보상 표)는 서버가 cfg 로 보내 줌.
   쓰는 법(acct.js 안): G3LRANK.draw(el, "week"|"season", {dn, addBtn, uid}) · G3LRANK.claim(say) */
(function(){
"use strict";
if(window.G3LRANK) return;
var K=window.G3ACCT&&window.G3ACCT._k;if(!K) return;
var esc=K.esc,note=K.note,rpc=K.rpc;
var TN={bronze:"브론즈",silver:"실버",gold:"골드"};
var ST={wk:"week"};   /* 주간 탭에서 이번 주 / 지난주 */

(function css(){if(document.getElementById("g3lrCss"))return;var s=document.createElement("style");s.id="g3lrCss";s.textContent=
  ".g3lr-hd{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:2px 2px 6px}"+
  ".g3lr-hd b{font-size:15px}.g3lr-hd small{opacity:.7}"+
  ".g3lr-me{border:1px solid var(--line);border-radius:12px;padding:9px 11px;margin:0 0 8px;font-size:14px;line-height:1.45}"+
  ".g3lr-me b{font-size:16px}"+
  ".g3lr-bar{position:relative;height:8px;border-radius:99px;background:var(--line);margin:9px 0 18px}"+
  ".g3lr-bar>i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:var(--acc)}"+
  ".g3lr-bar>em{position:absolute;top:-3px;width:2px;height:14px;background:currentColor;opacity:.45}"+
  ".g3lr-bar>em span{position:absolute;top:15px;left:50%;transform:translateX(-50%);font-size:11px;font-style:normal;white-space:nowrap;opacity:.9}"+
  ".g3lr-tr{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}"+
  ".g3lr-tr span{flex:1 1 0;min-width:78px;border:1px solid var(--line);border-radius:10px;padding:6px 7px;font-size:12px;line-height:1.35;text-align:center}"+
  ".g3lr-tr span b{display:block;font-size:13px}.g3lr-tr span.got{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}"+
  ".g3lr-t{display:inline-block;padding:1px 7px;border-radius:99px;font-size:11px;font-weight:700;border:1px solid currentColor;opacity:.85}"+
  ".g3lr-t.bronze{color:#b0703a}.g3lr-t.silver{color:#8a96a8}.g3lr-t.gold{color:#c99a12}"+
  ".g3lr-sub{display:flex;gap:6px;margin:0 0 8px}.g3lr-sub .btn{flex:1}";
  document.head.appendChild(s);})();

function md(s){var m=/^(\d+)-(\d+)-(\d+)/.exec(String(s||""));return m?(+m[2])+"/"+(+m[3]):"";}
function dleft(end,today){var a=Date.parse(end+"T00:00:00Z"),b=Date.parse(today+"T00:00:00Z");return isNaN(a)||isNaN(b)?0:Math.round((a-b)/864e5)+1;}
function tierOf(cfg,score){var t=null;(cfg.tiers||[]).forEach(function(x){if(score>=+x.at)t=x;});return t;}
function wkPts(cfg,rank){var w=cfg.week||[];return rank<=w.length?+w[rank-1]:+cfg.week_rest||0;}
function list(a){return a.join("·");}

/* 순위표. kind: "week"(이번 주·지난주) | "season". 다시 그리는 함수를 돌려 줌(칭호가 늦게 오면 acct.js 가 부름) */
function draw(el,kind,opt){
  opt=opt||{};var dn=opt.dn||function(n){return esc(n);},add=opt.addBtn||function(){return "";},uid=opt.uid||"";
  var k=kind==="season"?"season":(ST.wk==="lastweek"?"lastweek":"week"),data=null;
  el.innerHTML=note("불러오는 중…");
  el.onclick=function(e){var x=e.target.closest("[data-lk]");if(!x)return;ST.wk=x.dataset.lk;draw(el,"week",opt);};
  rpc("lounge_board",{p_kind:k}).then(function(d){var D=window.G3DECO,ids=(d&&d.rows||[]).map(function(r){return r.user_id;});
    return D&&D.prep&&ids.length?D.prep(ids).then(function(){return d;},function(){return d;}):d;}).then(function(d){
    if(!el.isConnected)return;data=d;paint();
  },function(){if(el.isConnected)el.innerHTML=note("순위를 불러오지 못했어요. 잠시 후 다시 해 주세요.");});
  function paint(){
    var d=data,cfg=d.cfg||{},rows=d.rows||[],me=d.me,min=+cfg.min||3,pay=d.reward!==false&&(+d.players||0)>=min,h="";
    if(k!=="season"){
      h+='<div class="g3lr-sub"><button class="btn sm'+(k==="week"?" pri":"")+'" data-lk="week">이번 주</button><button class="btn sm'+(k==="lastweek"?" pri":"")+'" data-lk="lastweek">지난주</button></div>';
      h+='<div class="g3lr-hd"><b>'+(k==="week"?"이번 주":"지난주")+' '+md(d.start)+'~'+md(d.end)+'</b><small>'+(+d.players||0)+'명 · 한 판 1점, 1등 +2점</small></div>';
      if(k==="week") h+='<div class="g3lr-me">'+(me?'내 순위 <b>'+me.rank+'위</b> · '+me.score+'점 <small class="dim">('+me.games+'판 · 1등 '+me.wins+'번)</small>'+(pay?'<br><small class="dim">지금 순위면 보상 +'+wkPts(cfg,me.rank)+'P</small>':'')
        :'<small class="dim">'+(uid?'이번 주 기록이 아직 없어요. 로그인한 사람과 온라인으로 한 판 하면 들어가요.':'로그인하면 내 순위가 여기 보여요.')+'</small>')+'</div>';
    }else{
      var sc=me?+me.score:0,top=(cfg.tiers||[]).slice(-1)[0],mx=top?Math.max(+top.at*1.15,sc):1,cur=tierOf(cfg,sc),nx=(cfg.tiers||[]).filter(function(t){return +t.at>sc;})[0],left=dleft(d.end,d.today);
      h+='<div class="g3lr-hd"><b>시즌 '+d.season+' · '+md(d.start)+'~'+md(d.end)+'</b><small>'+(left>0?left+'일 남음':'오늘 끝나요')+' · '+(+d.players||0)+'명</small></div>';
      h+='<div class="g3lr-me">'+(me?'내 점수 <b>'+sc+'점</b> · '+me.rank+'위'+(cur?' <span class="g3lr-t '+cur.k+'">'+esc(cur.n)+'</span>':''):'<small class="dim">'+(uid?'이번 시즌 기록이 아직 없어요.':'로그인하면 내 점수가 여기 보여요.')+'</small>')+
        (nx?'<br><small class="dim">'+esc(nx.n)+'까지 '+(+nx.at-sc)+'점</small>':me?'<br><small class="dim">가장 높은 단계예요. 1위면 챔피언 칭호도 받아요.</small>':'')+
        '<div class="g3lr-bar"><i style="width:'+Math.min(100,sc*100/mx).toFixed(1)+'%"></i>'+(cfg.tiers||[]).map(function(t){return '<em style="left:'+(+t.at*100/mx).toFixed(1)+'%"><span>'+esc(t.n)+'</span></em>';}).join("")+'</div></div>';
      h+='<div class="g3lr-tr">'+(cfg.tiers||[]).map(function(t){return '<span class="'+(sc>=+t.at?"got":"")+'"><b>'+esc(t.n)+' '+t.at+'점</b>'+(+t.pts?'+'+t.pts+'P':'')+(t.title?(+t.pts?' · ':'')+'칭호':'')+'</span>';}).join("")+
        (cfg.champ?'<span><b>시즌 1위</b>챔피언 칭호</span>':'')+'</div>';
    }
    if(!rows.length) h+=note(k==="week"?"이번 주 기록이 아직 없어요. 로그인한 사람끼리 온라인 한 판(2명 이상)이 점수가 돼요.":"아직 기록이 없어요.");
    else h+='<table class="sheet"><thead><tr><th>#</th><th>이름</th><th>점수</th><th>판</th><th>'+(k==="season"?"단계":"보상")+'</th></tr></thead><tbody>'+rows.map(function(r){
      var mine=uid&&r.user_id===uid,t=k==="season"?tierOf(cfg,+r.score):null;
      return '<tr'+(mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm">'+dn(r.name,r.user_id)+(uid&&!mine?' '+add(r.user_id):'')+'</td><td class="big">'+r.score+'</td><td class="num">'+r.games+'</td><td class="num">'+
        (k==="season"?(t?'<span class="g3lr-t '+t.k+'">'+esc(t.n)+'</span>':'-'):(pay?'+'+wkPts(cfg,r.rank)+'P':'-'))+'</td></tr>';}).join("")+'</tbody></table>';
    var w=cfg.week||[];
    if(k!=="season"&&d.reward===false) h+=note("이 주는 주간 랭킹을 시작하기 전이라 보상이 없어요.");
    h+=note(k==="season"?"시즌은 4주예요. 끝나면 다음에 들어올 때 단계 보상(포인트 한 번, 가장 높은 단계 하나)과 칭호가 자동으로 들어와요. 시즌 칭호는 상점 칭호 탭에서 달 수 있어요."
      :"월요일 0시에 정산돼요. "+min+"명 이상이면 1~"+w.length+"위 "+list(w)+"P, 그 아래는 "+(+cfg.week_rest||0)+"P를 다음에 들어올 때 자동으로 받아요. 시험 계정과 봇전·혼자 하기는 빠져요.");
    el.innerHTML=h;
  }
  return function(){if(data&&el.isConnected)paint();};
}

/* 지난 주·시즌 정산 + 내 새 보상 알림(로그인한 사람, 출석 뒤에 한 번). 받은 게 있으면 say 로 한 줄 */
function claim(say){
  return rpc("lounge_claim").then(function(d){var L=d&&d.new||[];if(!L.length)return L;
    var pts=0;L.forEach(function(x){pts+=+x.pts||0;});
    var x=L[L.length-1],t;
    if(L.length===1&&x.kind==="week") t="지난주 주간 랭킹 "+x.rank+"위! +"+x.pts+"P";
    else if(L.length===1) t="시즌 "+x.season+" "+(TN[x.tier]||"")+" 달성! +"+x.pts+"P"+(x.titles&&x.titles.length?" · 칭호 "+x.titles.join(", "):"");
    else t="주간·시즌 보상 +"+pts+"P를 받았어요"+(L.some(function(y){return y.titles&&y.titles.length;})?" · 새 칭호는 상점에서 달 수 있어요":"");
    if(say)say(t);return L;
  },function(){return [];});
}

window.G3LRANK={draw:draw,claim:claim};
})();
