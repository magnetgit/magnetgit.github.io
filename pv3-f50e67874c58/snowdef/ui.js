/* 눈고개 수비대 게임 안 화면의 조각들(글자·그림만 만듦, 상태는 game.js). 첫 화면·창은 공통 kit.css 그대로 */
(function(){
"use strict";
var SD=window.SD,SV=window.SV;
var I={coin:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5l1.6 3.6 3.9.4-2.9 2.6.8 3.9-3.4-2-3.4 2 .8-3.9-2.9-2.6 3.9-.4z" fill="#0d1430" stroke="none"/>',
 gate:'<path d="M4 20V8l4-4h8l4 4v12h-5v-7a3 3 0 0 0-6 0v7z"/>',home:'<path d="M3 12l9-8 9 8h-2.5v8h-5v-5h-3v5h-5v-8z"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>',play:'<path d="M7 4.5v15l12-7.5z"/>',ff:'<path d="M3 5.5v13l9-6.5zM12 5.5v13l9-6.5z"/>',
 up:'<path d="M12 3l8 9h-5v8H9v-8H4z"/>',back:'<path d="M10 5L3 12l7 7v-4h5a4 4 0 0 0 0-8h-1V4h1a7 7 0 0 1 0 14h-5z"/>',x:'<path d="M6 4l6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6-6-6z"/>',
 eye:'<path d="M12 5c5 0 8.5 4 10 7-1.5 3-5 7-10 7S3.5 15 2 12c1.5-3 5-7 10-7zm0 3.500A3.5 3.5 0 1 0 12 15.5 3.5 3.5 0 0 0 12 8.500z"/>',flag:'<path d="M5 3h2v2h12l-3 4 3 4H7v8H5z"/>',
 guard:'<path d="M12 2l8 3v7c0 5-3.5 8-8 10-4.5-2-8-5-8-10V5z"/>',rage:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 1.5-3 .5-7 2-10.500z"/>',crack:'<path d="M12 2l3 6-2 3 4 3-5 8 1-7-4-2 2-4z"/>',sleep:'<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="12" cy="12" r="3.2"/>',
 ball:'<circle cx="12" cy="12" r="7.5"/><path d="M8 11l3-3 5 1-1 5-4 1z" fill="#0d1430" stroke="none"/>',sling:'<path d="M5 3l2 0 1 7a4 4 0 0 0 8 0l1-7h2l-1 8a6 6 0 0 1-5 5v6h-2v-6a6 6 0 0 1-5-5z"/>',glaive:'<path d="M4 21L14 9l-2-4c4-3 7-3 9-2 .5 4-1 8-6 10l-1.5-2L5.5 22z"/>',blaster:'<path d="M2 8h13l2-2h4v7h-5l-1 2h-4l-2 5H5l2-6H2z"/>',staff:'<path d="M15 2l5 5-4 5-4-4-1 0-7 14-2-1L9.5 7.500z"/>',
 clock:'<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 4v5l3.5 2-1 1.700L11 13V7z"/>',warn:'<path d="M12 3l10 18H2zm-1 6v6h2V9zm0 7.500v2h2v-2z" fill-rule="evenodd"/>',check:'<path d="M4 12l3-3 3.5 3.500L18 5l3 3-10.5 11z"/>',lock:'<path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z"/>'};
function ic(k){return '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+(I[k]||"")+'</svg>';}
function n(v){return Math.round(v).toLocaleString();}
function cut(k){return '<img src="'+SV.cut(k)+'" alt="" draggable="false">';}
function art(k,v){return cut("tw_"+k+(v?"_"+v:""));}
function nameOf(S,k){var u=S.up[k];return u&&u.v?SD.TK[k][u.v].n:SD.TK[k].n;}
function pips(l,v){var s='<span class="pips">';for(var i=0;i<3;i++)s+='<i'+(i<l?' class="on"':'')+'></i>';return s+(v?'<em></em>':'')+'</span>';}
/* 아래 타워 카드 줄 */
var SHORT={peng:"단일 저격",squ:"빠른 연사",beav:"광역 포격",deer:"갑옷 녹임",racc:"느리게",wal:"길 막기",ott:"비행 격추",alp:"아군 응원",log:"몹 세우기",flame:"가까이 태우기"};
function tray(S,sel){
  return SD.TL.concat(SD.DL).map(function(k,i){var dv=SD.TK[k].dev;var u=S.up[k]||{l:0},c=SD.TK[k].cost,no=S.money<c;
    return (i===SD.TL.length?'<span class="dvT">장치</span>':"")+'<button class="tc'+(dv?" dv":"")+(sel===k?" on":"")+(no?" no":"")+'" data-k="'+k+'"><span class="ar">'+art(k,u.v)+'</span><b>'+nameOf(S,k)+'</b><small>'+SHORT[k]+'</small>'+(dv?"":pips(u.l,u.v))+'<span class="ct">'+ic("coin")+c+'</span><kbd>'+(i+1)%10+'</kbd></button>';}).join("");
}
/* 설명 속 숫자는 지금 강화가 더해진 값 */
function say(t,s){return t.replace(/\{(r|sl|as)\}/g,function(z,k){return k==="r"?String(+s.r.toFixed(1)):String(Math.round((s[k]||0)*100));});}
/* 능력 막대 */
function bars(s){
  function b(t,v,m,tx){return '<div class="st"><span>'+t+'</span><u><s style="width:'+Math.max(4,Math.min(100,v/m*100))+'%"></s></u><b>'+tx+'</b></div>';}
  var dps=s.ty==="beam"?s.d2:s.ty==="pool"?s.d:s.iv?s.d/s.iv*(s.two?2:1):0,h="";
  if(dps>0)h+=b("1초 피해",dps,60,dps.toFixed(0));if(s.ty!=="none")h+=b("사거리",s.r,9,+s.r.toFixed(1)+"칸");
  if(s.ty!=="aura"&&s.ty!=="beam"&&s.iv)h+=b("공격 간격",1.2/Math.max(.2,s.iv),4,s.iv.toFixed(2).replace(/0$/,"")+"초");
  if(s.ao)h+=b("폭발 범위",s.ao,3,s.ao.toFixed(1)+"칸");
  if(s.k==="wal"||s.k==="log")h+=b("체력",s.hp,1100,n(s.hp));
  if(s.ty!=="none")h+='<div class="tg"><em class="'+(s.gnd||s.ty==="pulse"&&s.gnd?"y":"n")+'">지상</em><em class="'+(s.air?"y":"n")+'">비행</em>'+(s.min?'<em class="m">바로 앞 '+s.min+'칸은 못 쏨</em>':"")+'</div>';
  return h;
}
function info(S,k,t){
  var s=SD.stat(S,k),v=s.v,b=SD.TK[k];
  return '<div class="iT"><span class="ar">'+art(k,v)+'</span><div><b>'+nameOf(S,k)+'</b>'+(b.dev?'<small class="dvN">장치 · 방어 때만 써요</small>':pips(s.l,v))+'</div></div><p>'+say(v?b[v].job:b.job,s)+'</p><p class="bad">'+say(v?b[v].lose:b.bad,s)+'</p>'+bars(s)+
    (t?'<div class="iB"><button class="gb" data-a="sell">'+ic("back")+'돌려놓기 <i>+'+t.paid+'</i></button></div><p class="nt">옮기려면 끌거나 다른 빈자리를 누르세요</p>':'');
}
/* 적 정보 */
function intel(S,tab,open,seen){
  var W=SD.waveOf(S.seed,S.w),by={},h='<div class="iH"><button data-t="mob"'+(tab==="mob"?' class="on"':"")+'>다가오는 적</button><button data-t="camp"'+(tab==="camp"?' class="on"':"")+'>공격할 성채</button></div>';
  if(tab==="mob"){
    W.sum.forEach(function(x){var b=by[x.k]||(by[x.k]={n:0,r:{}});b.n+=x.n;b.r[x.r]=(b.r[x.r]||0)+x.n;});
    h+='<div class="iL">'+SD.ORDER.filter(function(k){return by[k];}).map(function(k){var m=SD.MK[k];
      return '<button class="mb'+(open===k?" on":"")+'" data-m="'+k+'"><span class="ar">'+cut("mb_"+k)+'</span><span class="tx"><b>'+m.n+(seen[k]?"":' <em>처음</em>')+'</b><span class="rt">'+Object.keys(by[k].r).map(function(r){return '<i class="r'+r+'">'+["가운데","왼쪽","오른쪽"][r]+' '+by[k].r[r]+'</i>';}).join("")+'</span></span><strong>×'+by[k].n+'</strong></button>'+
        (open===k?'<div class="mbd"><p>'+m.job+'</p><div class="an"><span>잘 막는 타워</span>'+m.ans.map(function(a){return '<i>'+art(a,(S.up[a]||{}).v)+'</i>';}).join("")+'</div></div>':"");}).join("")+'</div>';
  }else{
    SD.campOf(S.seed,S.w).B.forEach(function(b){(by[b.k]=by[b.k]||{n:0}).n++;});
    h+='<div class="iL">'+Object.keys(SD.BK).filter(function(k){return by[k];}).map(function(k){var m=SD.BK[k];return '<button class="mb'+(open===k?" on":"")+'" data-m="'+k+'"><span class="ar">'+cut("eb_"+k)+'</span><span class="tx"><b>'+m.n+'</b><span class="ds">'+m.job+'</span></span><strong>×'+by[k].n+'</strong></button>'+(open===k?'<div class="mbd"><p>'+m.ans+'</p></div>':"");}).join("")+'</div><p class="nt">지금 배치한 타워들이 이 성채를 치러 가요</p>';
  }
  return h;
}
function spawn(S){                                 /* 길마다 나오는 적 표: 3D 위에 띄움 */
  var W=SD.waveOf(S.seed,S.w),r={};W.sum.forEach(function(x){(r[x.r]=r[x.r]||{})[x.k]=(r[x.r][x.k]||0)+x.n;});
  return Object.keys(r).map(function(q){return {r:+q,h:'<div class="sp">'+Object.keys(r[q]).map(function(k){return '<span>'+cut("mb_"+k)+'<b>'+r[q][k]+'</b></span>';}).join("")+'</div>'};});
}
/* 강화 화면 */
function forge(S,k,arm){
  var u=S.up[k]||{l:0,v:""},s=SD.stat(S,k),b=SD.TK[k],r="";
  var L=SD.TL.map(function(q){var w=S.up[q]||{l:0};return '<button class="fl'+(q===k?" on":"")+'" data-k="'+q+'"><span class="ar">'+art(q,w.v)+'</span><span><b>'+nameOf(S,q)+'</b>'+pips(w.l,w.v)+'</span></button>';}).join("");
  function stat2(a,c){var o="";[["피해",a.d2||a.d,c.d2||c.d,1],["사거리",a.r,c.r,1],["체력",a.hp,c.hp,0]].forEach(function(q){if(q[1]>0&&!(q[0]==="체력"&&0))o+='<div class="df"><span>'+q[0]+'</span><b>'+q[1].toFixed(q[3])+'</b><i>▸</i><b class="gd">'+q[2].toFixed(q[3])+'</b></div>';});return o;}
  if(u.l<3){var nx=SD.stat(S,k,u.l+1),c=SD.UPC[u.l];
    r='<div class="one"><div class="big">'+art(k,"")+'</div><div class="dt"><h3>'+b.n+'</h3>'+pips(u.l)+'<p>'+say(b.job,s)+'</p><div class="dfs">'+stat2(s,nx)+'</div><button class="go" data-a="up"'+(S.money<c?" disabled":"")+'>'+ic("up")+'<span>강화 '+(u.l+1)+'단계</span><em>'+ic("coin")+c+'</em></button><p class="nt">'+(S.money<c?"돈이 "+(c-S.money)+" 모자라요. ":"")+'강화는 이 판이 끝날 때까지 이어져요. 세 번 강화하면 두 갈래 가운데 하나로 바꿀 수 있어요.</p><div class="tw2"><span>'+art(k,"a")+'<b>'+b.a.n+'</b></span><span>'+art(k,"b")+'<b>'+b.b.n+'</b></span></div></div></div>';
  }else if(!u.v){
    r='<div class="two"><h3>어느 쪽으로 갈까요?</h3><p class="wr">'+ic("warn")+'한 번 고르면 이 판이 끝날 때까지 바꿀 수 없어요</p><div class="vs">'+["a","b"].map(function(v){var q=SD.stat(S,k,3,v),d=b[v];
      return '<div class="vc'+(arm===v?" arm":"")+'"><div class="big">'+art(k,v)+'</div><h4>'+d.n+'</h4><p class="ga"><i>+</i>'+say(d.job,q)+'</p><p class="ls"><i>−</i>'+say(d.lose,q)+'</p><div class="bs">'+bars(q)+'</div><button class="go" data-v="'+v+'"'+(S.money<SD.VARC?" disabled":"")+'><span>이쪽으로</span><em>'+ic("coin")+SD.VARC+'</em></button></div>';}).join("")+'</div></div>';
  }else r='<div class="one"><div class="big">'+art(k,u.v)+'</div><div class="dt"><h3>'+b[u.v].n+'</h3>'+pips(3,1)+'<p>'+say(b[u.v].job,s)+'</p><p class="bad">'+say(b[u.v].lose,s)+'</p><div class="bs">'+bars(s)+'</div><p class="nt">'+ic("lock")+'이 판에서는 이 모습으로 끝까지 가요</p></div></div>';
  return '<div class="fH"><h2>대장간</h2><div class="cn">'+ic("coin")+'<b>'+n(S.money)+'</b></div><button class="ib" data-a="close" aria-label="닫기">'+ic("x")+'</button></div><div class="fB"><div class="fL">'+L+'</div><div class="fR">'+r+'</div></div>';
}
/* 공격 준비 */
function plan(S,g){
  var O=S.off,c=[0,0],un=SD.uncovered(O);O.U.forEach(function(u){c[u.g]++;});
  var ok=[0,1].every(function(q){return !c[q]||SD.pathDone(O,q);});
  return '<div class="pT"><div class="gs"><button class="g0'+(g===0?" on":"")+'" data-g="0">1조 <b>'+c[0]+'</b></button><button class="g1'+(g===1?" on":"")+'" data-g="1">2조 <b>'+c[1]+'</b></button></div><button class="tb" data-a="redo">'+ic("back")+'길 다시 그리기</button><button class="tb" data-a="forge">'+ic("up")+'강화</button></div>'+
    '<div class="us">'+O.U.map(function(u){return '<button class="un g'+u.g+'" data-u="'+u.id+'">'+art(u.k,(S.up[u.k]||{}).v)+'<i>'+(u.g+1)+'</i></button>';}).join("")+'</div>'+
    '<div class="pB"><p'+(ok&&un.length?' class="w"':"")+'>'+(!ok?"길을 성채 앞까지 이어 주세요. 빛나는 갈림길을 차례로 누르면 돼요.":un.length?ic("warn")+"이 길에서 먼 건물이 "+un.length+"개 있어요. 길 끝에 닿은 뒤 따로 찾아가느라 시간이 걸려요.":"모든 건물이 길 가까이에 있어요. 제한 시간은 "+SD.OFFT+"초예요.")+'</p><button class="go big" data-a="go"'+(ok?"":" disabled")+'>'+ic("flag")+'<span>공격 시작</span></button></div>';
}
function bld(b,dm){var K=SD.BK[b.k];return '<div class="iT"><span class="ar">'+cut("eb_"+b.k)+'</span><div><b>'+K.n+'</b><small>체력 '+n(b.hp)+'</small></div></div><p>'+K.job+'</p><p class="gdt">'+ic("check")+K.ans+'</p>'+(K.d?'<div class="st"><span>한 번 피해</span><u><s style="width:'+Math.min(100,K.d*dm/1.2)+'%"></s></u><b>'+n(K.d*dm)+'</b></div><div class="st"><span>사거리</span><u><s style="width:'+K.r/9*100+'%"></s></u><b>'+K.r+'칸</b></div>':"");}
/* 끝 */
function end(S,best,isNew,mine){
  var w=SD.cleared(S),off=S.why==="off";
  return '<div class="eB"><small>'+(off?"공격대가 모두 쓰러졌어요":"산장을 지키지 못했어요")+'</small><div class="eN"><b>'+w+'</b><span>웨이브 돌파</span></div>'+(isNew?'<p class="nw">'+ic("flag")+'새 최고 기록</p>':'<p class="nw o">내 최고 '+best+'웨이브</p>')+
    '<div class="eS"><div><b>'+n(S.st.kill)+'</b><span>잡은 몹</span></div><div><b>'+n(S.st.built)+'</b><span>세운 타워</span></div><div><b>'+Math.floor(S.play/60)+'<i>분</i></b><span>싸운 시간</span></div></div>'+
    '<div class="eU">'+SD.TL.filter(function(k){return S.up[k]&&S.up[k].l;}).map(function(k){return '<span>'+art(k,S.up[k].v)+pips(S.up[k].l,S.up[k].v)+'</span>';}).join("")+'</div>'+
    '<p class="tip">'+(off?"먼저 노릴 건물과 갈림길을 바꿔 보세요. 둥지와 등대부터 부수면 쉬워져요.":"적 정보에서 잘 막는 타워를 확인하고 강화를 한두 종류에 모아 보세요.")+'</p>'+
    '<div class="eA">'+(mine?'<button class="go" data-a="again">'+ic("play")+'<span>1웨이브부터 다시</span></button>':"")+'<button class="gb" data-a="leave">나가기</button></div></div>';
}
function ask(t,d,y,no,warn){return '<div class="pl aB'+(warn?" wn":"")+'"><h3>'+t+'</h3><div class="aD">'+d+'</div><div class="aA"><button class="gb" data-y="0">'+(no||"아직이요")+'</button><button class="go" data-y="1"><span>'+y+'</span></button></div></div>';}
window.SU={ic:ic,n:n,cut:cut,art:art,nameOf:nameOf,pips:pips,tray:tray,info:info,intel:intel,spawn:spawn,forge:forge,plan:plan,bld:bld,end:end,ask:ask};
})();
