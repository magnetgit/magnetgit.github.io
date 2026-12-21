/* 칭호·닉네임 효과: 라운지 요트 다이스와 같은 서버 기능(looks_of)으로 사람마다 장착한 칭호·닉네임 효과를 불러와
   이름 HTML 을 만들어 줍니다. 모양은 deco.css. 새 서버 기능은 없습니다.
   쓰는 법: G3DECO.nameHTML(별명, uid) → 효과 입힌 이름 + 칭호 / G3DECO.nickHTML(별명, uid) → 이름만.
   처음 보는 uid 는 모아서 한 번에 불러오고, 바뀌면 window 에 "g3deco" 사건을 보냅니다. */
(function(){
"use strict";
var N=window.G3NET,NODB=!!(N&&N.Q&&N.Q.has("nodb")),C={},want={},T=0;
var FX=/^[a-z0-9]{2,20}$/,HEX=/^#[0-9a-f]{6}$/i,TIERS={plain:1,silver:1,gold:1,legend:1,god:1};
/* 불러온 모양은 기기에 적어 둠(최근 60명). 다음에 화면을 열면 서버 답을 기다리지 않고 바로 효과를 입혀 그림(뒤에서 새로 확인) */
var LSK="g3-deco-c";
try{var S0=JSON.parse(localStorage.getItem(LSK)||"{}");Object.keys(S0).forEach(function(u){var x=S0[u];if(x&&x.lk&&typeof x.t==="number")C[u]={lk:x.lk,s:JSON.stringify(x.lk),t:Math.min(x.t,Date.now())};});}catch(e){}
function save(){try{var ks=Object.keys(C).filter(function(u){return C[u].lk;}).sort(function(a,b){return C[b].t-C[a].t;}).slice(0,60),o={};ks.forEach(function(u){o[u]={lk:C[u].lk,t:C[u].t};});localStorage.setItem(LSK,JSON.stringify(o));}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function isU(u){return typeof u==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(u);}
function look(u){
  if(NODB||!N||!isU(u)) return null;
  var c=C[u];
  if(!c||Date.now()-c.t>180000){if(!want[u]){want[u]=1;if(!T)T=setTimeout(load,120);}}
  return c?c.lk:null;
}
function load(){
  T=0;var ids=Object.keys(want);want={};if(!ids.length)return;
  ids.forEach(function(u){C[u]={lk:C[u]?C[u].lk:null,s:C[u]?C[u].s:"",t:Date.now()};});
  return N.sb().then(function(c){return c.rpc("looks_of",{ids:ids});}).then(function(r){
    var ch=false;
    ((r&&r.data)||[]).forEach(function(x){
      var lk={nick:x.nick||null,title:x.title||null},s=JSON.stringify(lk),c=C[x.user_id];
      if(!c||c.s!==s)ch=true;C[x.user_id]={lk:lk,s:s,t:Date.now()};
    });
    save();
    if(ch){try{window.dispatchEvent(new Event("g3deco"));}catch(e){}}
  },function(){});
}
function nick(name,lk){
  var n=lk&&lk.nick;if(!n)return esc(name);
  if(typeof n.fx==="string"&&FX.test(n.fx))return '<span class="nk nk-'+n.fx+'">'+esc(name)+'</span>';
  return typeof n.c==="string"&&HEX.test(n.c)?'<span class="nk" style="color:'+n.c+'">'+esc(name)+'</span>':esc(name);
}
/* 꾸밈(st)이 따로 없던 업적 보상 칭호는 업적 id 로 게임별 꾸밈을 붙임(서버 데이터는 그대로) */
var ACH={fc_wins_10:"g3fcking",fc_fast2:"g3fcfast",sp_wins_10:"g3spking",sp_four_clear:"g3sp4",mn_wins_10:"g3mnking",mn_noboom:"g3mnsafe",ak_wins_10:"g3akking",ak_triple:"g3aksnipe",cu_wins10:"g3cuking",cu_button10:"g3cubtn",qz_wins10:"g3qzking",qz_perfect:"g3qzgenius",mg_maps:"g3mgdawn",mg_trans:"g3mgtrans"};
function title(t){
  if(!t||typeof t.t!=="string"||!t.t)return "";var tx=esc(t.t.slice(0,16));
  var st=typeof t.st==="string"&&FX.test(t.st)?t.st:(typeof t.ach==="string"&&ACH.hasOwnProperty(t.ach)?ACH[t.ach]:"");
  return '<span class="ttl t-'+(TIERS[t.tier]?t.tier:"plain")+(st?" ts-"+st:"")+'" data-t="'+tx+'">'+tx+'</span>';
}
window.G3DECO={
  look:look,
  nickHTML:function(name,uid){return nick(name,look(uid));},
  titleHTML:function(uid){var lk=look(uid);return title(lk&&lk.title);},
  nameHTML:function(name,uid){var lk=look(uid),t=title(lk&&lk.title);return nick(name,lk)+(t?" "+t:"");},
  /* 칭호 상품 data({t,tier,st})를 바로 그림(마이페이지 칭호 고르기) */
  titleOf:title,
  /* 닉네임 효과 상품 data({fx} 또는 {c})를 바로 그림(공통 상점 미리보기) */
  nickOf:function(name,d){return nick(name,{nick:d});},
  refresh:function(uid){if(C[uid])C[uid].t=0;look(uid);},
  /* 표를 그리기 전에 한 번에 불러 두기(순위표 등). 1.5초 넘게 걸리면 그냥 진행 */
  prep:function(ids){
    if(NODB||!N) return Promise.resolve();
    var need=(ids||[]).filter(function(u){return isU(u)&&!(C[u]&&C[u].lk!==undefined&&Date.now()-C[u].t<180000&&C[u].s!=="");});
    need.forEach(function(u){want[u]=1;});if(!need.length) return Promise.resolve();
    clearTimeout(T);T=0;
    return Promise.race([Promise.resolve(load()).then(null,function(){}),new Promise(function(ok){setTimeout(ok,1500);})]);
  }
};
})();
