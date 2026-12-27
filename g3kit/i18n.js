/* 언어 설정(한국어 / English). 모든 페이지의 <head> 에서 다른 스크립트보다 먼저 부릅니다.
   - 기본은 한국어. 한국어일 때는 언어 단추만 달고 아무 일도 하지 않습니다(사전도 받지 않음).
   - 영어일 때: 화면에 나타나는 한국어 글을 사전(g3kit/i18n/en-*.js)에서 찾아 그리기 전에 바꿔 놓습니다.
     게임 코드는 한국어 그대로 두면 되고, 새 글은 사전에 한 줄만 더하면 됩니다(_handoff/i18n.md).
   - 사전 열쇠의 {0} {1} 은 바뀌는 자리, <b> <i> <em> <small> <kbd> <u> <strong> 는 속성 없는 꾸밈만 씁니다.
   - 사람이 쓴 글(채팅·별명)과 퀴즈·십자말 문제는 바꾸지 않습니다.
   고른 언어: localStorage "g3-lang" ("ko"|"en"). 시험용: 주소에 ?lang=en */
(function(){
"use strict";
if(window.G3I18N) return;
var KEY="g3-lang",H=/[가-힣]/,me=document.currentScript,src=me&&me.src||"",base=src.replace(/i18n\.js.*$/,""),ver=(src.match(/\?.*$/)||[""])[0];
var q=null;try{q=new URLSearchParams(location.search).get("lang");}catch(e){}
var lang=q==="en"||q==="ko"?q:null;
if(!lang)try{lang=localStorage.getItem(KEY);}catch(e){}
if(lang!=="en") lang="ko";
var EN=lang==="en";
var A=window.G3I18N={lang:lang,add:function(){},t:function(s){return s;},set:set};

function set(l){
  try{localStorage.setItem(KEY,l==="en"?"en":"ko");}catch(e){}
  var u=new URL(location.href);
  if(u.searchParams.has("lang")){u.searchParams.delete("lang");location.replace(u.href);if(u.hash) location.reload();}
  else location.reload();
}

/* ── 언어 단추: 첫 화면 맨 위 줄(게임은 "← 게임 라운지" 옆, 라운지는 제목 위)의 오른쪽 ── */
var CSS=".g3lgRow{display:flex;align-items:center;justify-content:space-between;gap:10px;align-self:stretch;width:100%}"+
  ".g3lg{appearance:none;flex:none;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:7px 13px;border-radius:999px;border:1.5px solid var(--line,#8886);background:var(--panel,#fff2);color:inherit;font:700 13px/1.2 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}"+
  ".g3lg:hover,.g3lg:focus-visible{border-color:var(--acc,var(--accent,#c6442f))}.g3lg svg{width:15px;height:15px;flex:none;opacity:.85}"+
  (EN?"#coach::before{content:\"Coach\"!important}#hMode{overflow:hidden;text-overflow:ellipsis;min-width:0}.ccN{font-size:.86em!important;letter-spacing:-.03em}body.mgload #play:not([hidden])::after{content:\"Loading cat and monster models…\"!important}":"");
var st=document.createElement("style");st.textContent=CSS;(document.head||document.documentElement).appendChild(st);
function btn(){
  var b=document.createElement("button");b.type="button";b.className="g3lg";b.lang=EN?"ko":"en";
  b.setAttribute("aria-label",EN?"한국어로 바꾸기":"Switch to English");
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3 4 6 4 9.5s-1 6.5-4 9.5c-3-3-4-6-4-9.5s1-6.5 4-9.5z"/></svg><span>'+(EN?"한국어":"English")+'</span>';
  b.onclick=function(){set(EN?"ko":"en");};
  return b;
}
function mount(){
  if(document.querySelector(".g3lg")) return true;
  var a=document.querySelector("#home .panel>.back")||document.querySelector("main>.eyebrow");
  if(!a) return false;
  var r=document.createElement("div");r.className="g3lgRow";a.parentNode.insertBefore(r,a);r.appendChild(a);r.appendChild(btn());
  return true;
}
/* 첫 그림부터 자리를 차지하게: 윗줄이 생기는 대로 바로 답니다 */
var mw=new MutationObserver(function(){if(document.readyState==="loading"&&!ready()) return;if(mount()) mw.disconnect();});
function ready(){var a=document.querySelector("#home .panel>.back,main>.eyebrow");return !!(a&&a.nextElementSibling);}
mw.observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",function(){mount();mw.disconnect();});

if(!EN) return;

/* ───────────── 여기부터 영어일 때만 ───────────── */
document.documentElement.lang="en";
var D=Object.create(null),P=[],cache=new Map(),SIMPLE={B:1,I:1,EM:1,SMALL:1,KBD:1,U:1,STRONG:1},T0=0xE100;
var UNIT=/^[장명점번개판승패초분등칸줄턴수위발타](?![가-힣])/;   /* 숫자 뒤에 붙는 말: "방장"을 "방 + 장"으로 자르지 않게 */
function hc(s){var n=0;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);if(c>=0xAC00&&c<=0xD7A3)n++;}return n;}
function norm(s){return s.replace(/\s+/g," ").trim();}
function rx(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}
A.add=function(o){
  for(var k in o){
    if(/\{\d\}/.test(k)){
      var lit=k.split(/\{\d\}/),big="",n=0;lit.forEach(function(x){n+=hc(x)*3+x.length;if(hc(x)*3+x.length>hc(big)*3+big.length)big=x;});
      P.push({k:k,v:o[k],big:big,n:n,h:hc(k),re:null,ids:null});
    }else D[k]=o[k];
  }
  P.dirty=true;cache.clear();
};
function look(s,dep){
  /* 통째로 → 자리 표시 → 잘라서. [영어, 남은 한글 수, 틀에 맞았나] */
  if(D[s]!=null) return [D[s],0,1];
  var all=hc(s);if(!all) return [s,0];
  if(P.dirty){P.sort(function(a,b){return b.n-a.n;});P.dirty=false;}
  var best=null;
  if(dep<6) for(var i=0;i<P.length;i++){
    var p=P[i];if(p.big&&s.indexOf(p.big)<0) continue;
    if(!p.re){p.ids=[];p.re=new RegExp("^"+p.k.split(/(\{\d\})/).map(function(x,i,l){var m=/^\{(\d)\}$/.exec(x);if(m){p.ids.push(m[1]);return UNIT.test(l[i+1]||"")?"((?:.*?[^가-힣])?)":"(.*?)";}return rx(x);}).join("")+"$");}
    var m=p.re.exec(s);if(!m) continue;
    var left=0,cap={},bad=false;
    for(var j=1;j<m.length;j++){
      var c=m[j],r=part(c,dep+1);cap[p.ids[j-1]]=r[0];left+=r[1];
      if(r[1]&&(p.h<3||c.length>40||/[<>]/.test(c))) bad=true;   /* 짧은 틀이 사람 이름이나 긴 글을 잘못 자르지 않게 */
    }
    if(bad||best&&left>=best[1]) continue;
    best=[p.v.replace(/\{(\d)\}/g,function(z,d){return cap[d]==null?"":cap[d];}),left,1];
    if(!left) break;
  }
  if(best&&!best[1]) return best;
  var sp=split(s,dep);
  if(sp&&(!best||sp[1]<best[1])) best=sp;
  return best||[s,all];
}
var SEPS=[/(\n)/,/([.!?…]\s)/,/( · | — | \/ |\s*\|\s*)/,/(: |, |\s?\(|\)\s?|\[|\]|: ?)/,/(·|\/)/];
function split(s,dep){
  if(dep>5) return null;
  /* 앞뒤에 붙은 따옴표·이모지·숫자를 조금씩 떼고 찾음 */
  var m=/^([^가-힣<>\uE100-\uE1FF]*)([\s\S]*?)([^가-힣<>\uE100-\uE1FF]*)$/.exec(s),best=null,all=hc(s);
  if(m) for(var u=0;u<=Math.min(m[1].length,16);u++) for(var w=0;w<=Math.min(m[3].length,16);w++){
    if(u&&/\s/.test(s[u]||"")||w&&/\s/.test(s[s.length-w-1]||"")) continue;
    var h=s.slice(0,u),c=u||w?norm(s.slice(u,s.length-w)):"";
    if(c&&D[c]!=null&&!/\d$/.test(h)) return [h+D[c]+s.slice(s.length-w),0];
  }
  for(var i=0;i<SEPS.length;i++){
    var a=s.split(SEPS[i]);if(a.length<3) continue;
    var r=i===1?sents(a,dep):null,left=0,o="";
    if(r){o=r[0];left=r[1];}
    else a.forEach(function(x,j){if(j%2){o+=x;return;}var y=part(x,dep+1);o+=y[0];left+=y[1];});
    if(i===4&&left) continue;                      /* 가운뎃점·빗금은 모두 찾았을 때만(반쪽짜리 번역 막기) */
    if(left<(best?best[1]:all)) best=[o,left];
    if(best&&!best[1]) break;
  }
  return best;
}
/* 문장 여러 개: 사전에 두세 문장이 한 열쇠로 있을 수 있어 긴 묶음부터 */
function sents(a,dep){
  var l=[],o="",left=0;
  for(var k=0;k<a.length;k+=2){var x=(a[k]+(a[k+1]||"")).trim();if(x) l.push(x);}
  if(l.length>12) return null;
  for(var i=0;i<l.length;){
    var hit=null,j=l.length;
    for(;j>i;j--){if(i===0&&j===l.length) continue;var r=look(l.slice(i,j).join(" "),j-i>1?5:dep+1);if(!r[1]){hit=r;break;}}
    if(!hit){j=i+1;hit=part(l[i],dep+1);}
    o+=(o?" ":"")+hit[0];left+=hit[1];i=j;
  }
  return [o,left];
}
function part(c,dep){
  if(!H.test(c)) return [c,0];
  var a=/^\s*/.exec(c)[0],z=/\s*$/.exec(c)[0],k=norm(c),r=look(k,dep);
  if(r[1]){var m=/^(.+?)(이\(가\)|을\(를\)|으로|을|를|이|가|은|는|로|과|와)$/.exec(k);if(m){var r2=look(m[1],dep+1);if(!r2[1]) r=r2;}}
  return [a+r[0]+z,r[1]];
}
function tr(s){
  if(!s||!H.test(s)) return s;
  var r=cache.get(s);if(r!==undefined) return r;
  if(cache.size>6000) cache.clear();
  var a=/^\s*/.exec(s)[0],z=/\s*$/.exec(s)[0],k=norm(s),x=look(k,0);
  r=x[1]===hc(k)?s:a+x[0]+z;
  cache.set(s,r);if(r===s&&A.miss) A.miss(k);
  return r;
}
A.t=tr;

/* ── 화면 글 ── */
var SKIP=".nk,script,style,noscript,textarea,[data-noi18n],.g3lg,.g3c-ln>span,.g3c-bub,.g3fMemo,#qText,#opts .opt>span,#qInfo .src,#bd,#clue .tx,#lsBody button>span,.ansL";
var ATTR=["placeholder","title","aria-label","alt"];
function skip(e){return !!(e&&e.closest&&e.closest(SKIP));}
function simple(n){return n.nodeType===1&&SIMPLE[n.tagName]&&!n.attributes.length&&plainIn(n);}
function plainIn(n){for(var c=n.firstChild;c;c=c.nextSibling)if(!(c.nodeType===3||opaque(c)||simple(c)))return false;return true;}
function opaque(n){return n.nodeType===1&&n.tagName==="SPAN"&&(n.classList.contains("nk")||n.classList.contains("ttl"));}
function ser(ns,ob){
  var s="";ns.forEach(function(n){
    if(n.nodeType===3) s+=n.data.replace(/[<>]/g," ");
    else if(opaque(n)){s+=String.fromCharCode(T0+ob.length);ob.push(n);}
    else{var t=n.tagName.toLowerCase();s+="<"+t+">"+ser(Array.prototype.slice.call(n.childNodes),ob)+"</"+t+">";}
  });return s;
}
/* 사전 글을 요소로: innerHTML 을 쓰지 않고 정해진 꾸밈 태그만 만듭니다. 원래 있던 요소는 다시 씁니다 */
function build(s,ob,pool){
  var root=document.createDocumentFragment(),cur=root,stack=[];
  s.split(/(<\/?(?:b|i|em|small|kbd|u|strong)>|[\uE100-\uE1FF])/).forEach(function(x){
    if(!x) return;
    var m=/^<(\/?)(\w+)>$/.exec(x);
    if(m){
      if(m[1]){if(stack.length)cur=stack.pop();}
      else{var T=m[2].toUpperCase(),i=pool.findIndex(function(e){return e.tagName===T;}),e=i>=0?pool.splice(i,1)[0]:document.createElement(m[2]);while(e.firstChild)e.removeChild(e.firstChild);cur.appendChild(e);stack.push(cur);cur=e;}
    }else if(x.length===1&&x>="\uE100"&&x<="\uE1FF"){var o=ob[x.charCodeAt(0)-T0];if(o)cur.appendChild(o);}
    else cur.appendChild(document.createTextNode(x));
  });
  return root;
}
function runOf(el){
  /* 글·꾸밈·이름이 이어진 토막을 한 문장으로 봄 */
  var run=[],c=el.firstChild,nx;
  function flush(){
    var r=run;run=[];
    if(r.length>1&&r.some(function(n){return n.nodeType===3&&H.test(n.data)||n.nodeType===1&&!opaque(n)&&H.test(n.textContent);})){
      var ob=[],s=ser(r,ob),k=norm(s),x=look(k,0);
      if(x[0]!==k&&(!x[1]||x[1]<hc(k)*(x[2]?1:.4))){
        var pool=[];r.forEach(function(n){if(n.nodeType===1&&!opaque(n)){pool.push(n);n.querySelectorAll("*").forEach(function(e){if(SIMPLE[e.tagName])pool.push(e);});}});
        var mark=document.createComment("");el.insertBefore(mark,r[0]);
        var a=/^\s*/.exec(s)[0]?" ":"",z=/\s$/.test(s)?" ":"";
        ob.forEach(function(o){one(o);});
        var f=build(a+x[0]+z,ob,pool);
        r.forEach(function(n){if(n.parentNode===el)el.removeChild(n);});
        el.replaceChild(f,mark);return;
      }
    }
    r.forEach(function(n){if(n.nodeType===3)text(n);else one(n);});
  }
  for(;c;c=nx){nx=c.nextSibling;
    if(c.nodeType===3||c.nodeType===1&&(opaque(c)||simple(c))) run.push(c);
    else{flush();if(c.nodeType===1) one(c);}
  }
  flush();
}
/* 긴 소식 글은 통째로 있을 때만(반만 바뀐 글이 되지 않게) */
var WHOLE="#g3nw li,.g3nw-tx";
function text(n){var d=n.data;if(d&&H.test(d)){if(n.parentElement&&n.parentElement.closest(WHOLE)&&n.parentElement.tagName!=="B"&&look(norm(d),0)[1]) return;var t=tr(d);if(t!==d)n.data=t;}}
function attrs(e){
  for(var i=0;i<ATTR.length;i++){var v=e.getAttribute(ATTR[i]);if(v&&H.test(v)){var t=tr(v);if(t!==v)e.setAttribute(ATTR[i],t);}}
  if(e.classList&&e.classList.contains("ttl")){var d=e.getAttribute("data-t");if(d&&H.test(d))e.setAttribute("data-t",tr(d));}
}
function one(e){
  if(e.nodeType!==1||e.matches(SKIP)) {if(e.nodeType===1&&e.hasAttribute("placeholder")) attrs(e);return;}
  attrs(e);
  if(e.firstChild) runOf(e);
}
/* 문서를 읽는 중에는 아직 덜 들어온 맨 끝 토막을 건드리지 않음 */
var late=new Set();
function open_(e){
  if(document.readyState!=="loading") return false;
  for(var n=document.documentElement;n;n=n.lastElementChild)if(n===e)return true;
  return false;
}
function touch(e){
  if(!e||e.nodeType!==1||!e.isConnected||skip(e)&&!e.hasAttribute("placeholder")) return;
  if(open_(e)){late.add(e);for(var c=e.firstElementChild;c;c=c.nextElementSibling)touch(c);return;}
  while(e.parentNode&&(SIMPLE[e.tagName]&&!e.attributes.length)) e=e.parentNode;
  if(open_(e)){late.add(e);return;}
  one(e);
}
var mo=new MutationObserver(function(l){
  var s=new Set();
  if(late.size){late.forEach(function(e){s.add(e);});late.clear();}
  for(var i=0;i<l.length;i++){var r=l[i];
    if(r.type==="attributes"){if(r.target.nodeType===1&&H.test(r.target.getAttribute(r.attributeName)||"")&&!r.target.closest(".g3lg"))attrs(r.target);}
    else if(r.type==="characterData"){if(r.target.parentNode&&H.test(r.target.data))s.add(r.target.parentNode);}
    else if(r.addedNodes.length){
      var tx=false;
      for(var j=0;j<r.addedNodes.length;j++){var n=r.addedNodes[j];if(n.nodeType===3){if(H.test(n.data))tx=true;}else if(n.nodeType===1){if(SIMPLE[n.tagName]||opaque(n))tx=true;else s.add(n);}}
      if(tx)s.add(r.target);
    }
  }
  /* 부모가 함께 있으면 부모가 처리함 */
  s.forEach(function(e){for(var p=e.parentNode;p;p=p.parentNode)if(s.has(p))return;touch(e);});
  mo.takeRecords();
});
mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR});
document.addEventListener("DOMContentLoaded",function(){late.clear();if(document.body)one(document.body);one(document.head);mo.takeRecords();
  /* 처음 온 손님의 자동 별명도 영어로 */
  var nk=document.getElementById("nick"),g=nk&&/^손님(\d*)$/.exec(nk.value);if(g) nk.value="Guest"+g[1];
});

/* ── 캔버스 글·알림 창 ── */
var C2=window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype;
if(C2) ["fillText","strokeText"].forEach(function(k){var f=C2[k];C2[k]=function(s,x,y,w){
  if(typeof s!=="string"||!H.test(s)) return arguments.length>3?f.call(this,s,x,y,w):f.call(this,s,x,y);
  var t=tr(s);if(t===s||w!==undefined) return w!==undefined?f.call(this,t,x,y,w):f.call(this,t,x,y);
  return f.call(this,t,x,y,Math.max(1,M.call(this,s).width*1.35));   /* 한국어 자리보다 많이 넘치지 않게 살짝 좁힘 */
};});
var M=C2&&C2.measureText;
if(M) C2.measureText=function(s){return M.call(this,typeof s==="string"&&H.test(s)?tr(s):s);};
["alert","confirm","prompt"].forEach(function(k){var f=window[k];if(typeof f==="function")window[k]=function(s,d){return arguments.length>1?f.call(window,tr(String(s)),d):f.call(window,tr(String(s==null?"":s)));};});

/* ── 사전: 페이지보다 먼저 있어야 한국어가 잠깐 비치지 않음 ── */
var GAMES=/^(alkkagi|archery|baseball|board|bowling|carom|crossword|curling|darts|freecell|golf|hills|hockey|klondike|ludo|mage|mines|omok|onecard|pinball|plane|pool|quiz|snowdef|spider|tabletennis|yacht|yut)$/;
var root=base.replace(/g3kit\/$/,""),rel=location.href.split(/[?#]/)[0];rel=rel.indexOf(root)===0?rel.slice(root.length).split("/")[0]:"";
["common","server","news"].concat(GAMES.test(rel)?[rel]:[]).forEach(function(n){document.write('<script src="'+base+"i18n/en-"+n+".js"+ver+'"><\/script>');});
})();
