/* 눈고개 수비대 · 한 번에 조합하기: 만들 것 하나를 고르면 맵의 타워를 재료로 고르고, 없는 재료는 아래 재료부터 만들거나 골드로 삼(순수 셈, node 에서도 씀).
   만들 것의 열쇠 r: 유닛 id(falA …) | 고급 "peng_a" | 상위 함정 "swing" | 고급 함정 "#log".
   고르는 차례: 정해진 재료 칸부터, 힘을 보탠 적 없는 것부터, 싼 것부터. 같은 등급만 씀.
   없는 재료의 값은 밑 재료 값에 합치는 값을 더한 것. 밑 재료 하나의 값은 가게 값의 BX 배이고 가게 값은 뽑기(90)보다 늘 비쌈 */
(function(root){
"use strict";
var BX=1;
function init(E){
  var TK=E.TK,UN=E.UN,RX=E.RXO;
  function split(r){var z=r.split("_");return UN[r]?{k:UN[r].k,v:r,g:UN[r].g}:r.charAt(0)==="#"?{k:r.slice(1),v:"",u:1,g:1,dev:1}:RX[r]?{k:r,v:"",g:TK[r].g,dev:1}:{k:z[0],v:z[1],g:1};}
  function rkey(t){return TK[t.k].dev?t.u?"#"+t.k:t.k:t.v?UN[t.v]?t.v:t.k+"_"+t.v:t.k;}
  /* 재료 [[개수, 등급, 무엇]…] 와 합치는 값 */
  function recipe(r,w){var o=split(r);if(RX[r]){o.m=RX[r].m;o.fee=o.dev?E.tfee(r,w):E.feeRx(r,w);}
    else if(o.dev){o.m=[[2,0,"#"+o.k]];o.fee=0;}else if(o.g===1){o.m=[[2,0,o.k]];o.fee=E.FEE.add[1];}
    else{o.m=E.mixes(r);o.fee=E.FEE.add[2];o.mix=1;}return o;}
  /* 재료가 보이는 것인가: 특수와 히든 유닛은 한 번 얻어야 보임. 나머지는 늘 보임(고급은 귀띔이 곧 만드는 법이라 숨기지 않음) */
  function known(S,r){var o=split(r);if(o.dev||o.g!==2&&o.g<6)return true;return (S.rc||[]).indexOf(o.k+"_"+o.v)>=0;}
  function pool(S){var L=[];if(S.hd)L.push({t:S.hd,at:"hd",id:"@"});S.T.forEach(function(t){if(!E.noMat(S,t))L.push({t:t,at:"T",id:t.id});});(S.bn||[]).forEach(function(t,i){L.push({t:t,at:"bn",id:"bn"+i});});
    return L.sort(function(a,b){return (a.t.b||0)-(b.t.b||0)||(a.t.paid||0)-(b.t.paid||0);});}
  function wide(m){var w=m[2];return /\*$/.test(w)?2:/~$/.test(w)?3:E.CL[w]?1:0;}
  /* 이 칸에 올 수 있는 것들(싼 갈래만) */
  function cands(S,m){var g=m[1],w=m[2],L=[];
    if(w.charAt(0)==="#"){var a=/[*~]$/.test(w),x=w.slice(1);
      if(g>1){for(var q in RX)if(RX[q].dev&&TK[q].g===g&&(a||q===x)&&!(TK[q].span&&E.taken(S,q)))L.push(q);}
      else E.DL.forEach(function(k){if((a||k===x)&&E.isOpen(S,k))L.push(g?"#"+k:k);});return L;}
    if(g<2)E.TL.forEach(function(k){if(E.isOpen(S,k)&&E.fits({k:k,v:g?"a":""},m))L.push(g?k+"_a":k);});
    else if(g<6)for(var v in UN)if(UN[v].g===g&&E.fits({k:UN[v].k,v:v},m)&&!E.taken(S,v))L.push(v);
    return L;}
  /* 칸 하나를 골드로 채우는 가장 싼 길. X {L 가진 것, U 쓴 표시, P 빈손 값 외움} */
  function part(S,m,X,no){var b=null;cands(S,m).forEach(function(r){var o;
      if(no&&no.indexOf(split0(r))>=0)return;
      if(TK[r]&&!TK[r].g){o={r:r,k:r,v:"",g:0,c:Math.ceil(TK[r].cost*(TK[r].dev?1:BX)/5)*5,leaf:1,U:X.U};}
      else o=X.L.length&&known(S,r)?node(S,r,X,null,1):price(S,r,X);
      if(o&&(!b||o.c<b.c||o.c===b.c&&used(o)<used(b)))b=o;});
    return b;}
  function split0(r){return TK[r]?r:split(r).k;}
  function used(o){return o.leaf||o.buy1?0:o.S.reduce(function(a,s){return a+(s.e?1:s.p?used(s.p):0);},0);}
  function price(S,r,X){if(!(r in X.P)){X.P[r]=null;var o=node(S,r,{L:[],U:"",P:X.P},null,1);if(o){o.buy1=1;o.kn=known(S,r)?1:0;}X.P[r]=o;}var z=X.P[r];return z&&Object.assign({},z,{U:X.U});}
  /* 만들 것 하나를 풂: S 칸 [{m, i, e 가진 것 | p 채울 길}], c 드는 골드 모두. pk 사람이 정한 것 {칸: id | "$" 사기}, me 꼭 넣을 타워 */
  function node(S,r,X,pk,sub,me){var o=recipe(r,S.w),L=[],U=X.U,c=o.fee,bad=false;if(!o.m)return null;
    o.m.forEach(function(m,i){for(var n=0;n<m[0];n++)L.push({m:m,i:i});});
    function has(e){return U.indexOf("|"+e.id+"|")>=0;}
    function kinds(s){var K=[];L.forEach(function(q){if(q===s)return;if(/~$/.test(s.m[2])&&q.i===s.i||o.mix&&L[0].m[1]===0){var k=q.e?q.e.t.k:q.p?q.p.k:"";if(k)K.push(k);}});return K;}
    function can(e,s){return !has(e)&&E.fits(e.t,s.m)&&kinds(s).indexOf(e.t.k)<0;}
    function put(s,e){s.e=e;U+="|"+e.id+"|";}
    var ord=L.map(function(s,j){return j;}).sort(function(a,b){return wide(L[a].m)-wide(L[b].m)||L[b].m[1]-L[a].m[1]||a-b;});
    if(pk)ord.forEach(function(j){if(!pk[j]||pk[j]==="$")return;var e=X.L.filter(function(q){return q.id===pk[j];})[0];if(e&&can(e,L[j])){put(L[j],e);L[j].pk=1;}});
    if(me&&U.indexOf("|"+me+"|")<0){var em=X.L.filter(function(q){return q.id===me;})[0];em&&ord.some(function(j){if(!L[j].e&&!(pk&&pk[j]==="$")&&can(em,L[j])){put(L[j],em);return true;}});}
    ord.forEach(function(j){var s=L[j];if(s.e||pk&&pk[j]==="$")return;var e=X.L.filter(function(q){return !(sub&&q.t.b)&&can(q,s);})[0];if(e)put(s,e);});
    ord.forEach(function(j){var s=L[j];if(s.e||bad)return;var p=part(S,s.m,{L:pk&&pk[j]==="$"?[]:X.L,U:U,P:X.P},kinds(s));if(!p){s.no=1;bad=true;return;}s.p=p;U=p.U;c+=p.c;});
    if(bad&&sub)return null;
    o.r=r;o.S=L;o.c=c;o.U=U;o.bad=bad;return o;}
  /* PR: 빈손 값을 외워 두는 곳. 판이 그대로인 동안 여러 조합을 셀 때 함께 씀(조합 책) */
  /* 화면과 act("make") 가 부르는 것. use 쓰는 타워들, buy [{r,k,v,u,n,c}] 살 것(만들어 쓰는 것은 그 밑의 산 것), part 가진 칸 수, gold 모두 드는 골드 */
  function plan(S,r,pk,me,PR){var o=node(S,r,{L:pool(S),U:"",P:PR||{}},pk,0,me),use=[],B={};if(!o)return null;
    function walk(n,j){n.S.forEach(function(s,i){var q=j==null?i:j;if(s.e)use.push({t:s.e.t,at:s.e.at,id:s.e.id,m:s.i,j:q});else if(s.p){if(s.p.leaf||s.p.buy1){var b=B[s.p.r]||(B[s.p.r]={r:s.p.r,k:s.p.k,v:s.p.v,u:s.p.u,g:s.p.g,n:0,c:0});b.n++;b.c+=s.p.c;}else walk(s.p,q);}});}
    walk(o,null);
    var x={r:r,k:o.k,v:o.v,u:o.u||0,g:o.g,dev:o.dev?1:0,kn:known(S,r),big:!!(UN[o.v]&&UN[o.v].big),fee:o.fee,gold:o.c,S:o.S,use:use,buy:Object.keys(B).map(function(k){return B[k];}),all:o.S.length,have:o.S.filter(function(s){return s.e;}).length,bad:o.bad,taken:E.taken(S,UN[o.v]?o.v:o.dev&&!o.u?o.k:"-")};
    /* 까닭: hid 숨은 조합(재료가 모두 있어야만), shut 아직 열리지 않은 재료, tk 이미 있음, sp 자리 없음, gold 골드 모자람 */
    x.why=x.taken?"tk":!x.kn&&!(x.g===6&&x.have===x.all)?"hid":x.bad?"shut":"";
    if(!x.why&&!E.cellsOf(S,x,1).length)x.why="sp";if(!x.why&&S.money<x.gold)x.why="gold";x.ok=!x.why;return x;}
  /* 칸 j 에 바꿔 넣을 수 있는 가진 것들 */
  function swaps(S,x,j){var s=x.S[j];return pool(S).filter(function(e){return E.fits(e.t,s.m)&&!x.S.some(function(q,i){return i!==j&&q.e&&(q.e.id===e.id&&q.pk||/~$/.test(s.m[2])&&q.i===s.i&&q.e.t.k===e.t.k);});});}
  return {plan:plan,split:split,rkey:rkey,known:known,swaps:swaps,recipe:recipe};
}
var o={init:init,set:function(v){BX=v;}};
if(typeof module!=="undefined"&&module.exports)module.exports=o;else root.SDK=o;
})(typeof window!=="undefined"?window:this);
