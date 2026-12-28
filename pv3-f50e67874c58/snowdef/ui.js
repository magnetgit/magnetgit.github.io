/* 눈고개 수비대 게임 안 화면의 조각들(글자·그림만 만듦, 상태는 game.js). 첫 화면·창은 공통 kit.css 그대로 */
(function(){
"use strict";
var SD=window.SD,SV=window.SV;
var I={draw:'<path fill-rule="evenodd" d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm2 3.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm8 0a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm-4 4a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm-4 4a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm8 0a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z"/>',merge:'<path d="M2 4h6l4 6 4-6h6l-7.500 10v6h-5v-6z"/>',wall:'<path d="M3 5h11v4H3zM3 11h6v4H3zM11 11h6v4h-6zM3 17h11v3H3zM17 3l5 3-3 1 2 4-4-3z"/>',steam:'<path d="M7 20c-3-3 2-5 0-8s2-5 0-8h2.500c2 3-2 5 0 8s-3 5 0 8zM13.500 20c-3-3 2-5 0-8s2-5 0-8H16c2 3-2 5 0 8s-3 5 0 8z"/>',dizzy:'<path d="M12 3a9 9 0 1 1-9 9h2.500A6.500 6.500 0 1 0 12 5.500 5 5 0 1 1 7 11h2.300A2.700 2.700 0 1 0 12 7.800 3 3 0 0 1 12 3z"/>',book:'<path d="M4 4h6a2 2 0 0 1 2 2 2 2 0 0 1 2-2h6v14h-6a2 2 0 0 0-2 2 2 2 0 0 0-2-2H4z"/>',coin:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5l1.6 3.6 3.9.4-2.9 2.6.8 3.9-3.4-2-3.4 2 .8-3.9-2.9-2.6 3.9-.4z" fill="#0d1430" stroke="none"/>',
 gate:'<path d="M4 20V8l4-4h8l4 4v12h-5v-7a3 3 0 0 0-6 0v7z"/>',home:'<path d="M3 12l9-8 9 8h-2.5v8h-5v-5h-3v5h-5v-8z"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>',play:'<path d="M7 4.5v15l12-7.5z"/>',ff:'<path d="M3 5.5v13l9-6.5zM12 5.5v13l9-6.5z"/>',
 up:'<path d="M12 3l8 9h-5v8H9v-8H4z"/>',back:'<path d="M10 5L3 12l7 7v-4h5a4 4 0 0 0 0-8h-1V4h1a7 7 0 0 1 0 14h-5z"/>',x:'<path d="M6 4l6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6-6-6z"/>',
 eye:'<path d="M12 5c5 0 8.5 4 10 7-1.5 3-5 7-10 7S3.5 15 2 12c1.5-3 5-7 10-7zm0 3.500A3.5 3.5 0 1 0 12 15.5 3.5 3.5 0 0 0 12 8.500z"/>',crown:'<path d="M3 7l4.500 4L12 4l4.500 7L21 7l-2 11H5z"/>',flag:'<path d="M5 3h2v2h12l-3 4 3 4H7v8H5z"/>',
 guard:'<path d="M12 2l8 3v7c0 5-3.5 8-8 10-4.5-2-8-5-8-10V5z"/>',rage:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 1.5-3 .5-7 2-10.500z"/>',crack:'<path d="M12 2l3 6-2 3 4 3-5 8 1-7-4-2 2-4z"/>',sleep:'<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="12" cy="12" r="3.2"/>',
 ball:'<circle cx="12" cy="12" r="7.5"/><path d="M8 11l3-3 5 1-1 5-4 1z" fill="#0d1430" stroke="none"/>',sling:'<path d="M5 3l2 0 1 7a4 4 0 0 0 8 0l1-7h2l-1 8a6 6 0 0 1-5 5v6h-2v-6a6 6 0 0 1-5-5z"/>',glaive:'<path d="M4 21L14 9l-2-4c4-3 7-3 9-2 .5 4-1 8-6 10l-1.5-2L5.5 22z"/>',blaster:'<path d="M2 8h13l2-2h4v7h-5l-1 2h-4l-2 5H5l2-6H2z"/>',staff:'<path d="M15 2l5 5-4 5-4-4-1 0-7 14-2-1L9.5 7.500z"/>',
 clock:'<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 4v5l3.5 2-1 1.700L11 13V7z"/>',warn:'<path d="M12 3l10 18H2zm-1 6v6h2V9zm0 7.500v2h2v-2z" fill-rule="evenodd"/>',check:'<path d="M4 12l3-3 3.5 3.500L18 5l3 3-10.5 11z"/>',flake:'<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9.5 3.800L12 6l2.500-2.200M9.500 20.200L12 18l2.500 2.200M3 10.500l3.200-1-.7-3.300M21 13.500l-3.200 1 .7 3.300M21 10.500l-3.200-1 .7-3.300M3 13.500l3.200 1-.7 3.300" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',pin:'<path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.500A2.500 2.500 0 1 0 12 11.500 2.500 2.500 0 0 0 12 6.500z"/>',
 hop:'<path d="M3 19c1-9 6-9 8-1 1-6 4-8 7-6" stroke="currentColor" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M15 6l7 3-4 6z"/>',aim:'<path d="M12 1v6M12 17v6M1 12h6M17 12h6" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 2.600a5.400 5.400 0 1 1 0 10.800 5.400 5.400 0 0 1 0-10.800z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2"/>',
 fin:'<path d="M3 21L14 10l-2.500-2.500L21 3l-4.500 9.500L14 10M3 21l1-5 4 4z"/><path d="M4 4l5 5M20 20l-5-5" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',multi:'<path d="M12 2l4 6h-2.500v13h-3V8H8zM4 7l4 5H6v9H3v-9H1zM20 7l3 5h-2v9h-3v-9h-2z"/>',
 drop:'<path d="M12 2c4 5.500 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7.500 7-13z"/>',thorn:'<path d="M2 21L6 7l3 9 3-14 3 14 3-9 4 14z"/>',push:'<path d="M3 5h3v14H3zM9 10h6V5l7 7-7 7v-5H9z"/>',ring:'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15z" fill-rule="evenodd"/><circle cx="12" cy="12" r="3.600"/>',dice:'<path d="M4 4h7v7H4zM13 13h7v7h-7z"/><path d="M14 5a6 6 0 0 1 5 5M10 19a6 6 0 0 1-5-5" stroke="currentColor" stroke-width="2.200" fill="none"/>',swap:'<path d="M4 8h11V4l6 6-6 0H4zM20 16H9v4l-6-6h17z"/>',
 lock:'<path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z"/>'};
function ic(k){return '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+(I[k]||"")+'</svg>';}
function n(v){return Math.round(v).toLocaleString();}
function cut(k,s){return '<img src="'+SV.cut(k,s)+'" alt="" draggable="false">';}
/* 작은 그림(cut/s/)이 아직 없는 유닛은 큰 그림으로 */
document.addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="IMG"&&/\/cut\/s\//.test(t.src))t.src=SV.cut(t.src.match(/\/cut\/s\/([^.?]+)/)[1]);},true);
/* 새 유닛은 모델이 나올 때까지 지금 있는 동물의 모습(mv)을 빌림 */
function look(v){return v&&SD.UN[v]?SD.UN[v].mv:v||"";}
function art(k,v,big){var s=big?0:1;if(v&&SD.UN[v]&&SD.UN[v].md)return cut(SD.UN[v].md,s);v=look(v);return cut(k==="loon"?"vh_balloon":"tw_"+k+(v?"_"+v:""),s);}   /* big: 큰 칸에 크게 보일 때만 */
function nameOf(S,k,v){return SD.vt(k,v).n;}
/* 설명 줄: 어떤 동물이 무엇을 하는지. 함정은 하는 일만 */
function ds(k,v){return SD.vt(k,SD.TK[k].dev?"":v).ds||SHORT[k];}
/* 등급: 이름은 등급 색으로, 옆에 등급 이름표(색만으로 가르지 않게) */
function gr(k,v){return SD.TK[k].dev?SD.TK[k].g||(v==="u"||v==="up"?1:-1):SD.gOf({k:k,v:v});}
function nm(k,v){var g=gr(k,v);return '<span class="gn'+(g<0?"":" g_"+g)+'">'+(SD.TK[k].dev?v?SD.TK[k].u.n:SD.TK[k].n:SD.vt(k,v).n)+'</span>';}
function gt(g){return '<i class="gt g_'+g+'">'+SD.GD[g].n+'</i>';}
function cls(k,v){return SD.clsOf({k:k,v:v}).map(function(c){return SD.CL[c];}).join(" · ");}
/* 새 유닛의 설명: 능력표에서 바로 만듦(숫자가 늘 맞게) */
var TYS={bolt:"멀리서 쏘아 맞혀요",shell:"터지는 탄을 던져 둘레를 함께 때려요",hook:"몹을 붙잡아 끌어당겨요",pulse:"큰 소리로 둘레의 몹을 모두 때려요",pool:"뜨거운 웅덩이를 남겨 계속 때려요",cone:"불을 뿜어 앞을 모두 때려요",beam:"빛줄기를 끊임없이 쏘아요",aura:"둘레의 타워를 도와요"};
function jobU(s){var y=SD.STY[s.v];if(y)return y.j;return s.ty==="slash"?s.wide>=2.5?"둘레를 크게 휩쓸어요":s.wide<=.6?"앞을 길게 베어요":"앞을 넓게 베어요":TYS[s.ty]||"";}
/* 공격하러 갈 때의 역할 한 줄: 치유, 탑 멈추기, 탑 느리게 */
function roleU(k,v){if(SD.TK[k].dev)return "";var u={k:k,v:v||""},J=SD.roleOf(SD.JAM,u),t=SD.roleOf(SD.HEAL,u)||v==="crnB"?"공격하러 갈 때 우리 편을 치유해요":J?J.n>1?"공격하러 갈 때 상대 탑 여럿을 잠깐 멈춰 더 아프게 해요":"공격하러 갈 때 상대 탑 하나를 잠깐 멈춰 더 아프게 해요":k==="racc"?"공격하러 갈 때 상대 탑의 공격을 느리게 해요":"";return t?'<p class="gdt rlO">'+ic("rage")+"<span>"+t+"</span></p>":"";}
function chips(s){var L=[],p=function(x){return Math.round(x*100)+"%";};
  var y=SD.STY[s.v]&&SD.STY[s.v].f;if(y){if(s.brn)L.push("불 붙이기");}else if(s.multi)L.push("한 번에 "+s.multi+"마리");else if(s.two)L.push("한 번에 2마리");if(!y){if(s.pierce)L.push("꿰뚫기");if(s.ric)L.push("옆으로 "+s.ric+"번 튐");if(s.clus)L.push("또 터짐");if(s.brn)L.push("불 붙이기");}
  if(s.chip>=2||s.melt)L.push("갑옷 깎기");if(s.sl)L.push(p(s.sl)+" 느리게");if(s.dsl)L.push(p(s.dsl)+" 느리게");if(s.stm)L.push(s.stm+"초 얼리기");if(s.gst)L.push(s.gst+"초 붙들기");if(s.bury)L.push("눈에 파묻기");if(s.stk)L.push("맞을수록 느려짐");if(s.psm)L.push("밀쳐 내기");
  if(s.cap)L.push("길에서 "+s.cap+"마리 막기");if(s.thn)L.push("맞은 피해 되돌리기");if(s.slam)L.push("땅에 내리꽂기");
  if(s.as)L.push("둘레 공격 속도 +"+p(s.as));if(s.far)L.push("둘레 사거리 +"+s.far+"걸음");if(s.shout)L.push(s.shout+"초마다 힘찬 응원");if(s.brave)L.push("둘레 기절 줄이기");if(s.rep)L.push("성문 고치기");if(s.care)L.push("막는 타워 치유");if(s.spot||s.mk)L.push("약점 표시");if(s.nh)L.push("몹 치유 막기");if(s.sixth)L.push("여섯 번째는 더 크게");
  return L.length?'<div class="chs">'+L.map(function(x){return "<span>"+x+"</span>";}).join("")+'</div>':"";}
function loseU(s){return s.ty==="aura"?"스스로 공격하지 않아요":!s.air?"나는 몹은 때리지 못해요":s.min?"바로 앞 몹은 때리지 못해요":s.r<=3.5?"가까이 온 몹만 때려요":s.iv>=2.6?"공격 간격이 길어요":"";}
function pips(l,m){var s='<span class="pips">';for(var i=0;i<(m||5);i++)s+='<i'+(i<l?' class="on"':'')+'></i>';return s+'</span>';}
/* 특성: 고를 카드가 남은 타워들, 그 타워가 가진 특성 줄 */
function pend(S){return S.T.filter(function(t){return SD.cards(S,t);});}
function trs(k,L,sw){L=(L||[]).filter(Boolean);return L.length?'<div class="trs">'+L.map(function(t){var q=(SD.TR[k]||{})[t]||SD.trOf(k,"eagl")[t];return q?'<div class="trr"><span>'+ic(q.ic)+'</span><p><b>'+q.n+'</b>'+(sw?q.job:"")+'</p></div>':"";}).join("")+'</div>':"";}
function mny(S,c){return S.money<c?" disabled":"";}
/* 아래 타워 카드 줄 */
var SHORT={peng:"단일 저격",squ:"빠른 연사",beav:"광역 포격",deer:"갑옷 녹임",racc:"느리게",wal:"길 막기",ott:"비행 격추",alp:"아군 응원",log:"몹 세우기",flame:"가까이 태우기",aa:"하늘만 쏘기",ice:"미끄러짐",net:"묶어 두기",roll:"길 따라 치기",swing:"길 휩쓸기",steam:"갑옷 녹이기",skynet:"끌어내리기",fixwall:"스스로 고치는 벽",firegate:"모아서 태우기",turn:"되돌려 보내기",flak:"하늘 구름",sluice:"물결로 떠밀기",maker:"눈사람 보내기",heart:"모든 함정 한 번 더"};
/* 타워 수. 한도가 있는 도전에서만 "3/12" */
function cnt(S){var m=SD.capU(S);return SD.heads(S)+(m<1e3?" / "+m:"");}
/* 뽑기 단추. 뽑은 것은 손에 든 채로 여기 보이고, 자리를 고르면 세워짐 */
function drawB(S,sel){var h=S.hd,f=SD.heads(S)>=SD.capU(S);
  if(h){var g=gr(h.k,h.v);return '<button class="tc hd b_'+g+(sel==="@"?" on":"")+'" data-k="@" data-h="1"><span class="ar">'+art(h.k,h.v)+'</span>'+gt(g)+'<b>'+nm(h.k,h.v)+'</b><small>'+ds(h.k,h.v)+'</small><span class="ct">뽑은 타워</span></button>';}
  return [0,1].map(function(i){var c=SD.DR[i].c;return '<button class="tc dr d'+i+(S.money<c?" no":"")+'" data-a="draw" data-h="'+i+'"><span class="ar">'+ic("draw")+'</span><b>'+(i?"좋은 뽑기":"타워 뽑기")+'</b><small>'+(i?"높은 등급 더 자주":"무작위 하나")+'</small>'+(i?"":'<span class="nq'+(f?" f":"")+'">'+cnt(S)+'</span>')+'<span class="ct">'+ic("coin")+c+'</span><kbd>'+(i?"T":"R")+'</kbd></button>';}).join("");}
function tray(S,sel){
  return drawB(S,sel)+SD.TL.concat(SD.DL).map(function(k,i){var dv=SD.TK[k].dev,c=SD.TK[k].cost,m=S.T.filter(function(t){return t.k===k&&!SD.UN[t.v];}).length,no=S.money<c||(dv?SD.devs(S)>=SD.capD(S):SD.heads(S)>=SD.capU(S));
    if(!SD.isOpen(S,k))return '<button class="tc lkd" data-k="'+k+'"><span class="ar">'+art(k,"")+'</span>'+ic("lock")+'<b>'+SD.TK[k].n+'</b><small>'+ds(k,"")+'</small><span class="ct">'+SD.OPEN[k]+'웨이브에 열림</span></button>';
    return (i===SD.TL.length?'<button class="dvT" data-a="dvs">함정 <i>'+SD.devs(S)+"/"+SD.capD(S)+'</i></button>':"")+'<button class="tc'+(dv?" dv":"")+(sel===k?" on":"")+(no?" no":"")+'" data-k="'+k+'"><span class="ar">'+art(k,"")+'</span><b'+(nameOf(S,k).length>8?' class="ln"':"")+'>'+nameOf(S,k)+'</b><small>'+ds(k,"")+'</small>'+(m?'<span class="nq">'+m+'</span>':"")+'<span class="ct">'+ic("coin")+c+'</span>'+(i<10?'<kbd>'+(i+1)%10+'</kbd>':"")+'</button>';}).join("");
}
/* 설명 속 숫자는 지금 강화가 더해진 값 */
function say(t,s){return t.replace(/\{(r|sl|as)\}/g,function(z,k){return k==="r"?String(+s.r.toFixed(1)):String(Math.round((s[k]||0)*100));});}
/* 능력 막대 */
function bars(s){
  function b(t,v,m,tx){return '<div class="st"><span>'+t+'</span><u><s style="width:'+Math.max(4,Math.min(100,v/m*100))+'%"></s></u><b>'+tx+'</b></div>';}
  var dps=s.ty==="beam"?s.d2:s.ty==="pool"?s.d:s.iv?s.d/s.iv*(s.two?2:1):0,h="";
  if(dps>0)h+=b("1초 피해",dps,60,dps.toFixed(0));if(s.ty!=="none"||s.air)h+=b("사거리",s.r,9,+s.r.toFixed(1)+"걸음");
  if(s.ty!=="aura"&&s.ty!=="beam"&&s.iv)h+=b("공격 간격",1.2/Math.max(.2,s.iv),4,s.iv.toFixed(2).replace(/0$/,"")+"초");
  if(s.ao)h+=b("폭발 범위",s.ao,3,s.ao.toFixed(1)+"걸음");
  if(s.k==="wal"||SD.isWall(s.k))h+=b("체력",s.hp,SD.TK[s.k].g?4000:1100,n(s.hp));
  if(s.use)h+=b("쓰는 횟수",s.use,40,s.use+"번");
  if(s.prk||s.pad&&s.d||s.ball||SD.TK[s.k].g&&s.d)h+=b("한 번 피해",s.d,90,s.d.toFixed(0));
  if((s.ty!=="none"||SD.TK[s.k].g&&s.d)&&s.ty!=="aura")h+='<div class="tg"><em class="'+(s.gnd||s.ty==="pulse"&&s.gnd?"y":"n")+'">지상</em><em class="'+(s.air?"y":"n")+'">비행</em>'+(s.min?'<em class="m">바로 앞 '+s.min+'걸음은 못 쏨</em>':"")+'</div>';
  return h;
}
function info(S,k,t,bn,mm,ma){
  var mvB='<button class="gb mv_'+(ma?" on":"")+'" data-a="mv">'+ic("hop")+(ma?"옮길 칸을 눌러요":"옮기기")+"</button>";
  if(k==="@"){var h_=S.hd;k=h_.k;var hv=h_.v||"";}
  var b=SD.TK[k],s=t?SD.sOf(S,t):SD.stat(S,k,hv||""),v=t?t.v||(b.dev?s.v:""):hv||"",U=SD.UN[v],q=v&&!b.dev?SD.vt(k,v):b,g=gr(k,v),fx=t&&b.dev&&SD.worn(t)?SD.fixCost(t):0,np=t&&!b.dev&&t.sp===SD.MID;
  return '<div class="iT'+(t?" pk_":"")+'"><span class="ar">'+art(k,b.dev?v?"up":"":v)+'</span><div><b>'+nm(k,v)+'</b>'+(b.dev?"":'<small class="ds">'+ds(k,v)+'</small>')+(b.dev?'<small class="dvN">'+(g>0?gt(g):"")+'함정 · 방어 때만 써요</small>':'<small class="dvN bst">'+gt(g)+(g?s.n?pips(s.n,SD.BUM):cls(k,v):SHORT[k])+'</small>')+'</div>'+(U?"":'<button class="gb more" data-a="tint">자세히</button>')+'</div><p'+(SD.STY[s.v]?' class="jb"':"")+'>'+(U?jobU(s):say(b.dev&&v?b.u.job:q.job,s))+'</p>'+(U&&SD.SKL[s.v]?'<p class="gdt">'+ic("rage")+"<span><b>"+SD.SKL[s.v].n+"</b> "+SD.SKL[s.v].j+"</span></p>":"")+(U?chips(s):"")+roleU(k,v)+(b.dev&&t?"":'<p class="bad">'+(U?loseU(s):say(v&&!b.dev?q.lose:b.bad,s))+'</p>')+(bn>=0?'<p class="gdt bfn">'+ic("check")+'응원 받는 타워 <b>'+bn+'</b></p>':"")+(t?strip(S,t):"")+(t&&!b.dev?trs(k,t.tr):"")+(b.dev&&t&&!b.g?"":bars(s))+(b.dev&&t&&!v&&!b.g?'<button class="go dup dvd" data-a="dup"'+(S.money<b.cost?" disabled":"")+'><span><b>하나 더 사서 합치기</b><small>'+b.u.job+'</small></span><em>'+ic("coin")+b.cost+'</em></button>':"")+
    (t&&SD.cards(S,t)?'<button class="go dup mgb" data-a="pick"><span class="tkI">'+ic("aim")+'</span><span><b>특성 고르기</b><small>카드 석 장 가운데 하나</small></span></button>':"")+
    (t&&!b.dev?'<div class="mgR">'+(np?"":mvB)+(!v&&S.sw!==S.w?'<button class="gb sw_" data-a="swp"'+(S.money<SD.SWAPC?" disabled":"")+'>'+ic("swap")+'바꾸기 <i>'+SD.SWAPC+'</i></button>':"")+'<button class="gb" data-a="sell">'+ic("back")+(t.fr>=t.paid?"돌려놓기":"팔기")+' <i>+'+SD.refund(t)+'</i></button></div>':"")+
    (fx?'<button class="go dup fxb" data-a="fix"'+(S.money<fx?" disabled":"")+'><span><b>고치기</b><small>'+(t.k==="log"?"남은 체력 "+n(t.hp):"남은 횟수 "+(t.n||0))+'</small></span><em>'+ic("coin")+fx+'</em></button>':"")+
    (t?(b.dev?'<div class="iB">'+mvB+'<button class="gb" data-a="sell">'+ic("back")+(t.fr>=t.paid?"돌려놓기":"팔기")+' <i>+'+SD.refund(t)+'</i></button></div>':"")+'<p class="nt">'+(np?"큰 전설은 한가운데에만 설 수 있어요":"옮기려면 끌거나 <b>옮기기</b>를 누르세요"+(b.dev?v||b.g?"":"<br><span>같은 함정 위에 끌어다 놓으면 고급이 돼요</span>":"<br><span>다른 타워 위에 끌어다 놓으면 합쳐져요</span>"))+'</p>':'');
}
/* 동물 바꾸기 창 */
function swap(S,t){return '<div class="mgB pcB"><div class="mgH"><h3>어떤 동물로 바꿀까요?</h3><button class="ib" data-a="x" aria-label="닫기">'+ic("x")+'</button></div><p class="wr tq">'+ic("check")+'웨이브마다 한 번, 일반 타워 하나를 다른 동물로 바꿔요. 값은 '+SD.SWAPC+'</p><div class="swL">'+SD.TL.filter(function(k){return k!==t.k&&SD.isOpen(S,k);}).map(function(k){return '<button class="swB" data-sw="'+k+'"><span class="ar">'+art(k,"")+'</span><b>'+SD.TK[k].n+'</b><small>'+ds(k,"")+'</small></button>';}).join("")+'</div></div>';}
/* 합치기 창: 나올 수 있는 결과를 나란히 놓고 지금 타워와 견줌 */
function merge(S,o,X){
  var t=S.T.filter(function(q){return q.id===o.to;})[0],p=o.id&&S.T.filter(function(q){return q.id===o.id;})[0];if(!t)return "";
  var src=p||(o.hand?S.hd:{k:t.k,paid:0});if(!src)return "";var RXH=(X&&X.length?'<div class="kxl mxr"><h5>이 둘이 들어가는 다른 조합</h5><div class="kxr">'+X.slice(0,8).map(function(q){return kxb(q.e,'data-rx="'+q.e.r+'"');}).join("")+'</div></div>':""),R=SD.sums(S,t,src),s=SD.sOf(S,t),c0=p||o.hand?0:SD.TK[t.k].cost,ot=S.T.filter(function(x){return x!==t&&x!==p;}),p0=SD.power(S),two=R.length<3&&!R.some(function(r){return SD.UN[r.r.split("_")[1]];});
  function it(q){return '<span class="mi"><span class="ar">'+art(q.k,q.v)+'</span>'+nm(q.k,q.v)+'</span>';}
  return '<div class="mgB two'+(R.length<2||!two?" pcB":"")+'"><div class="mgH"><h3>'+(R.length>1?"무엇으로 합칠까요?":R[0]&&R[0].up?"힘을 보탤까요?":"이렇게 합칠까요?")+'</h3><button class="ib" data-a="x" aria-label="닫기">'+ic("x")+'</button></div><div class="mix">'+it(t)+'<i>+</i>'+it(src)+(S.ph==="def"?'<small>합치는 3초쯤은 둘 다 공격하지 못해요</small>':"")+'</div>'+(R.length>2?RXH:"")+'<div class="vs'+(R.length<2?" one_":two?"":" many")+'">'+R.map(function(r){
    var z=r.r.split("_"),k=z[0],v=z[1]||"",g=gr(k,v),nb=r.up?Math.min(SD.BUM,(t.b||0)+(SD.keyOf(src)===r.r?src.b||0:0)+1):r.b||0,q=SD.stat(S,k,v,nb,r.up?(t.tr||[]).slice(0,nb):[]),d=SD.vt(k,v),U=SD.UN[v],c=r.fee+c0,dp=SD.power(S,ot.concat([{k:k,v:v,b:nb}]))-p0;
    return '<div class="vc b_'+g+'"><div class="big">'+art(k,v,1)+'</div><h4>'+nm(k,v)+gt(g)+'<small class="ds">'+ds(k,v)+'</small></h4><p class="ga"><i>+</i>'+(r.up?"더 세지고 특성 카드를 하나 골라요":U?jobU(q):say(d.job,q))+'</p>'+(U&&!r.up?chips(q):"")+(r.up?"":roleU(k,v))+(r.up?pips(nb,SD.BUM):'<p class="ls"><i>−</i>'+(U?loseU(q)||"재료 둘이 하나가 돼요":say(d.lose,q))+'</p>')+'<div class="bs"><div class="df"><span>공격 전투력</span><b class="'+(dp<0?"wd":"gd")+'">'+(dp<0?"−":"+")+n(Math.abs(dp))+'</b></div>'+(two||r.up?vary(s,q):"")+'</div><button class="go" data-r="'+r.r+'"'+(r.up?' data-u="1"':"")+(S.money<c?" disabled":"")+'><span>'+(r.up?"힘 보태기":"이걸로 합치기")+'</span>'+(c?'<em>'+ic("coin")+c+'</em>':"")+'</button></div>';}).join("")+'</div>'+(R.length>2?"":RXH)+'</div>';
}
var RCN=SD.RCP.length;
/* 재료 한 가지의 그림과 이름 */
function mat(m){var w=m[2],g=m[1],d=w.charAt(0)==="#"&&w.slice(1);if(d==="*"||d==="~")return {h:'<i class="cl_">?</i>',n:d==="~"?"서로 다른 함정":"아무 함정"};if(d)return {h:art(d,g===1?"up":""),n:g===1?SD.TK[d].u.n:SD.TK[d].n};return SD.UN[w]?{h:art(SD.UN[w].k,w),n:SD.UN[w].n}:SD.CL[w]?{h:'<i class="cl_">'+ic(CLI[w])+'</i>',n:SD.CL[w]}:w==="*"||w==="~"?{h:'<i class="cl_">?</i>',n:w==="~"?"서로 다른 동물":"아무나"}:{h:art(w,g===1?"a":""),n:g===1?SD.kin(w):SD.TK[w].n};}
var CLI={air:"fin",asup:"eye",far:"aim",near:"glaive",grd:"guard",pull:"hop",sup:"guard"};
/* 조합 책: 전용 조합식 서른넷. f: 이 타워가 들어가는 것만 */
var ALLX=SD.RX.concat(SD.TRX);
function un_(r){return SD.UN[r]||{k:r,g:SD.TK[r].g,key:r,dev:1};}
function rows(S,f){return ALLX.map(function(x){return SD.plan(S,x.r);}).filter(function(p){return !f||ALLX.some(function(x){return x.r===p.r&&x.m.some(function(m){return SD.fits(f,m);});});});}
/* 고급과 특수: 겹쳐서 만드는 것. 전용 조합식과 같은 모양의 줄로, 한 번 얻기 전에는 재료 대신 귀띔 */
var LOWS=null;
function lows(){return LOWS||(LOWS=SD.RCP.map(function(q){var z=q.split("_"),U=SD.UN[z[1]];return U?U.g===2?{key:q,k:z[0],v:z[1],g:2,c:U.c,q:U.q,m:SD.mixes(z[1])}:null:{key:q,k:z[0],v:z[1],g:1,m:[[2,0,z[0]]]};}).filter(Boolean).sort(function(a,b){return a.g-b.g||(a.q||0)-(b.q||0);}));}
var LHN={air:"원거리 동물끼리 합쳐 보세요",asup:"원거리 동물과 지원 동물을 합쳐 보세요",far:"원거리 동물과 다른 동물을 합쳐 보세요",near:"근거리 동물과 다른 동물을 합쳐 보세요",grd:"방어 동물과 다른 동물을 합쳐 보세요",pull:"끌어당기는 동물과 다른 동물을 합쳐 보세요",sup:"지원 동물과 다른 동물을 합쳐 보세요"};
/* 줄 오른쪽: 드는 돈이 적힌 단추. 누르면 미리 보기 */
function mkB(S,z){var x=z.x;return '<div class="rxB">'+(S.ph!=="place"&&S.ph!=="def"?'<small>공격이 끝나면 합칠 수 있어요</small>':/^(tk|hid|shut)$/.test(x.why)?'<small>'+mkNo(S,x)+'</small>':'<button class="go'+(x.ok?"":" lo_")+'" data-cr="'+x.r+'"><span>조합하기</span><em>'+ic("coin")+n(x.gold)+'</em></button>'+(x.ok?"":'<small>'+mkNo(S,x)+'</small>'))+'</div>';}
/* 맵의 타워 둘로 바로 만들 수 있는 것들. 같은 타워는 둘까지만 봄: 타워 90마리면 짝이 4천 가지. 책을 한 번 그릴 때 한 번만 셈 */
function pairs(S){var N={},R={},x,A=S.T.concat(S.hd||[]).filter(function(t){return !SD.TK[t.k].dev&&!t.mg&&!t.mb&&(N[x=t.k+"_"+(t.v||"")]=(N[x]||0)+1)<3;});
  A.forEach(function(a,i){A.forEach(function(b,j){if(i!==j)SD.sums(S,a,b).forEach(function(r){if(!r.up)R[r.r]=1;});});});return {A:A,R:R};}
function lowRow(S,q,rc,z,PA){
  var x,kn=q.g===1||rc.indexOf(q.key)>=0,A=PA.A,h=q.m.map(function(){return 0;}),ok=false,y;
  if(q.g===1){h[0]=Math.min(2,A.filter(function(t){return SD.fits(t,q.m[0]);}).length);ok=h[0]>1;}
  else{ok=!!PA.R[q.key];
    if(ok)h=[1,1];else{x=A.filter(function(t){return SD.fits(t,q.m[0]);})[0];y=A.filter(function(t){return SD.fits(t,q.m[1])&&(!x||t.k!==x.k);})[0];h=[x?1:0,y?1:0];}}
  return '<div class="rx b_'+q.g+(z.o<2?" ok":"")+'"><span class="ar">'+art(q.k,q.v)+'</span><div class="rxT"><b>'+nm(q.k,q.v)+gt(q.g)+'<small>'+ds(q.k,q.v)+(q.c?" · "+SD.CL[q.c]:"")+(q.g===1||q.q===2?" · 뽑기로도 나와요":"")+'</small></b><div class="rxM">'+
    (kn?q.m.map(function(m,i){var a=mat(m),L=SD.CL[m[2]]?SD.TL.filter(function(k){return SD.KC[k].indexOf(m[2])>=0;}):[];return '<span class="'+(h[i]>=m[0]?"y":"")+'"><i class="ar">'+a.h+'</i><em>'+gt(m[1])+(m[2]==="*"?"다른 동물":a.n)+'<b>'+h[i]+"/"+m[0]+'</b></em>'+(L.length?'<i class="kc">'+L.map(function(k){return art(k,"");}).join("")+'</i>':"")+'</span>';}).join("")
      :'<span><i class="cl_">?</i><em>???</em></span><span><i class="cl_">?</i><em>???</em></span>')+'</div>'+(kn?q.q===3?'<p class="hnt">둘 가운데 하나만 고급이면 돼요</p>':"":'<p class="hnt">'+(q.g===1?"같은 일반 타워 둘을 합쳐 보세요":LHN[q.c]+(q.q===3?". 하나는 고급으로":""))+'</p>')+'</div>'+mkB(S,z)+'</div>';}
/* 재료를 누르면 갈 곳: "등급|무엇". 일반은 뽑기로 얻으니 없음 */
function goOf(m){var w=m[2];if(w.charAt(0)==="#")return SD.TK[w.slice(1)]&&SD.TK[w.slice(1)].g?"9|"+w.slice(1):"";return m[1]>0?m[1]+"|"+w:"";}
function hitJ(j,k,v,c,g){return g===j.g&&(j.w==="*"||j.w==="~"||j.w===v||j.w===c||g===1&&(j.w===k||SD.CL[j.w]&&SD.KC[k].indexOf(j.w)>=0));}
/* 책에 나오는 그림들의 주소: 미리 받아 둘 때 씀 */
function pics(){var h=ALLX.map(function(x){var u=un_(x.r);return art(u.k,u.dev?"":x.r);}).concat(lows().map(function(q){return art(q.k,q.v);}),SD.TL.map(function(k){return art(k,"")+art(k,"a");}),SD.DL.map(function(k){return art(k,"")+art(k,"up");})).join("").match(/src="[^"]+/g).map(function(s){return s.slice(5);});return h.filter(function(s,i){return h.indexOf(s)===i;});}
function recipe(S,o){var PA;o=o||{};if(o.j){var j_=o.j,w_=j_.w;o={g:j_.g,j:j_};}var c=(S.rc||[]).concat(S.tc||[]),f=o.t&&S.T.filter(function(t){return t.id===o.t;})[0],L=rows(S,f),pl=S.ph==="place";
  if(!f&&o.g)L=L.filter(function(p){var u=un_(p.r);return o.g===9?u.dev:!u.dev&&u.g===o.g;});if(o.j)L=L.filter(function(p){var u=un_(p.r);return u.dev?p.r===w_:hitJ(j_,u.k,p.r,u.c,u.g);});var LW=f?[]:lows().filter(function(q){return o.j?hitJ(j_,q.k,q.v,q.c,q.g):!o.g||o.g===q.g;});L.sort(function(a,b){return (b.ok?1:0)-(a.ok?1:0)||a.n/a.all-b.n/b.all||un_(a.r).g-un_(b.r).g;});
  var RR=L.map(function(p){return {p:p,x:plOf(S,p.r)};}).concat(LW.map(function(q){return {q:q,x:plOf(S,q.g===2?q.v:q.key)};})),TR_={"":1,gold:3,sp:4,shut:5,tk:6,hid:7};
  RR.forEach(function(z){z.o=z.x.ok&&!z.x.buy.length?0:TR_[z.x.why];});RR.sort(function(a,b){return a.o-b.o||(a.o===3?a.x.gold-b.x.gold:a.o<2?b.x.g-a.x.g||a.x.gold-b.x.gold:a.x.g-b.x.g);});
  function row(z){var p=z.p,u=un_(p.r),kn=u.g<6||c.indexOf(u.key)>=0,md=ALLX.filter(function(x){return x.r===p.r;})[0].m;
    return '<div class="rx b_'+u.g+(z.o<2?" ok":"")+'"><span class="ar'+(u.dev||c.indexOf(u.key)>=0?"":" nf")+'">'+art(u.k,u.dev?"":p.r)+'</span><div class="rxT"><b>'+(kn?nm(u.k,u.dev?"":p.r):'<span class="gn g_6">???</span>')+gt(u.g)+'<small>'+(u.dev?"함정":(kn?ds(u.k,p.r)+" · ":"")+SD.CL[u.c])+(u.g===3&&!u.dev?" · 뽑기로도 나와요":"")+(u.big?" · 한가운데에만":u.dev&&SD.TK[u.k].span?" · 곧은 길 두 칸":"")+'</small></b>'+(kn?'<div class="rxM">'+md.map(function(m,i){var a=mat(m),h=m[0]-p.miss[i];var go=goOf(m);return '<span class="'+(h>=m[0]?"y":"")+(go?' go_" data-go="'+go+'" role="button" tabindex="0':"")+'"><i class="ar">'+a.h+'</i><em>'+gt(m[1])+a.n+'<b>'+h+"/"+m[0]+'</b></em></span>';}).join("")+'</div>':'<p class="hnt">'+SD.HINT[p.r]+'</p>')+'</div>'+mkB(S,z)+'</div>';}
  function pc(x){return +(x*100).toFixed(1)+"%";}
  return '<div class="two bk"><h3>조합 책 <small>'+c.length+' / '+(RCN+SD.TRX.length)+'</small></h3>'+
    (o.j?'<p class="wr tq jp"><button class="gb" data-jb="1">'+ic("back")+'돌아가기</button><span>'+gt(j_.g===9?SD.TK[w_].g:j_.g)+(j_.w==="*"||j_.w==="~"?"아무나":mat([1,j_.g===1?1:j_.g===9?0:j_.g,j_.g===9?"#"+w_:w_]).n)+' <b>만드는 법</b></span></p>':f?'<p class="wr tq">'+nm(f.k,SD.TK[f.k].dev?f.u?"u":"":f.v)+' 들어가는 조합식 <button class="gb" data-all="1">모두 보기</button></p>':'<details class="hlp"><summary>합치는 법과 뽑기 확률</summary><p>타워 둘을 겹치면 하나로 합쳐져요. 같은 일반 타워 둘은 고급이 되고, 다른 둘은 특수가 돼요. 특수를 모으면 고대와 전설까지 올라가요.</p><p>조합하기를 누르면 맵에 있는 타워를 재료로 쓰고, 없는 재료는 돈으로 채워요. 놓을 칸을 누르기 전에는 아무것도 쓰지 않아요.</p><p>특수의 재료는 합치거나 뽑아서 한 번 얻으면 보여요. 조합식의 재료를 누르면 그 재료를 만드는 법으로 가요.</p><p>전설부터는 종류마다 하나씩만 둘 수 있어요. 큰 전설은 한가운데에만 서고, 자리가 차 있으면 기다려요.</p><p>함정도 같은 것 둘을 합치면 고급이 되고, 조합식대로 모으면 특수부터 신화까지 올라가요. 함정은 뽑지 않고 돈으로 사요. 전설과 신화 함정은 곧은 길 두 칸을 차지하고, 종류마다 하나씩만 둘 수 있어요.</p><table><tr><th></th>'+[0,1,2,3].map(function(g){return '<th class="g_'+g+'">'+SD.GD[g].n+'</th>';}).join("")+'</tr>'+SD.DR.map(function(d,i){return '<tr><td>'+(i?"좋은 뽑기":"타워 뽑기")+' '+d.c+'</td><td>'+pc(1-d.p[0]-d.p[1]-d.p[2])+'</td><td>'+pc(d.p[0])+'</td><td>'+pc(d.p[1])+'</td><td>'+pc(d.p[2])+'</td></tr>';}).join("")+'</table><p>특수 이상이 '+SD.PITY+'번 동안 안 나오면 다음은 꼭 특수예요. 지금 '+(S.pt||0)+'번째</p></details><div class="gT">'+[0,1,2,3,4,5,6,9].map(function(g){return '<button data-gt="'+g+'" class="'+((o.g||0)===g?"on ":"")+(g&&g<9?"g_"+g:"")+'">'+(g===9?"함정":g?SD.GD[g].n:"모두")+'</button>';}).join("")+'</div>')+
    ((S.bn||[]).length?'<div class="bnL"><b>기다리는 큰 전설</b>'+S.bn.map(function(t,i){return '<button class="gb" data-bn="'+i+'"'+(pl?"":" disabled")+'>'+art(t.k,t.v)+nm(t.k,t.v)+'<em>한가운데로</em></button>';}).join("")+'</div>':"")+
    '<div class="rxs">'+(RR.length?RR.map(function(z){return z.p?row(z):lowRow(S,z.q,c,z,PA||(PA=pairs(S)));}).join(""):'<p class="nt">들어가는 조합식이 없어요</p>')+'</div></div>';}
/* 지금 바로 만들 수 있는 조합식의 수 */
function ready(S){return ALLX.filter(function(x){return SD.plan(S,x.r).ok;}).length;}
/* 아종으로 바꾸면 달라지는 것: 지금 ▸ 바꾼 뒤. 나아지면 초록, 못해지면 주황 */
function vary(a,q){
  function dps(s){return s.ty==="beam"?s.d2:s.ty==="pool"?s.d:s.iv?s.d/s.iv*(s.two?2:1):0;}
  function L(v){return v?"됨":"안 됨";}
  var h="",R=[["1초 피해",dps(a),dps(q),0,1,""],["사거리",a.r,q.r,1,1,"걸음"],["공격 간격",a.ty==="aura"?0:a.iv,q.ty==="aura"?0:q.iv,2,-1,"초"],["폭발 범위",a.ao||0,q.ao||0,1,1,"걸음"],["체력",a.hp,q.hp,0,1,""],["느리게",(a.sl||0)*100,(q.sl||0)*100,0,1,"%"],["공격 속도 응원",(a.as||0)*100,(q.as||0)*100,0,1,"%"],["치유 막기",(a.nh||0)*100,(q.nh||0)*100,0,1,"%"]];
  R.forEach(function(x){var d=(x[2]-x[1])*x[4];if(Math.abs(d)<(x[3]?.05:.5))return;h+='<div class="df"><span>'+x[0]+'</span><b>'+(+x[1].toFixed(x[3]))+x[5]+'</b><i>▸</i><b class="'+(d>0?"gd":"wd")+'">'+(+x[2].toFixed(x[3]))+x[5]+'</b></div>';});
  if(!!a.air!==!!q.air)h+='<div class="df"><span>나는 몹 공격</span><b>'+L(a.air)+'</b><i>▸</i><b class="'+(q.air?"gd":"wd")+'">'+L(q.air)+'</b></div>';
  if((a.min||0)!==(q.min||0))h+='<div class="df"><span>못 쏘는 가까운 곳</span><b>'+(a.min||0)+'걸음</b><i>▸</i><b class="'+((q.min||0)<(a.min||0)?"gd":"wd")+'">'+(q.min||0)+'걸음</b></div>';
  if((a.cap||0)!==(q.cap||0))h+='<div class="df"><span>막는 수</span><b>'+(a.cap||0)+'</b><i>▸</i><b class="'+((q.cap||0)>(a.cap||0)?"gd":"wd")+'">'+(q.cap||0)+'</b></div>';
  return h||'<p class="nt">숫자는 그대로예요</p>';
}
/* 타워 소개 카드 */
var SPOTS={peng:"길이 길게 내다보이는 가운데 자리",squ:"길이 꺾여 몹이 오래 머무는 곳 바로 옆",wal:"길 위. 뒤에는 공격하는 타워를 두어요. 길가에 세우면 길을 막지 않고 옆에서 때려요",beav:"길에서 조금 물러난 자리. 앞에서 몹을 세워 주면 더 좋아요",deer:"몹이 막혀 서 있는 곳 바로 옆",alp:"공격하는 타워 여럿의 한가운데",racc:"길이 만나는 곳, 공격하는 타워들 앞쪽",ott:"성문 가까이. 나는 몹은 모두 성문으로 와요",log:"공격하는 타워들의 사거리 안쪽 길",flame:"벽이나 바다코끼리 바로 앞 길",aa:"성문 가까이. 나는 몹은 모두 성문으로 와요",ice:"공격하는 타워들의 사거리에 막 들어서는 길",net:"비버나 화염 방사기가 닿는 길",roll:"곧고 긴 길의 끝. 몹이 오는 쪽으로 굴러가요",swing:"공격하는 타워들의 사거리 안쪽 길",steam:"공격하는 타워들의 사거리에 막 들어서는 길",skynet:"성문 가까이. 옆에 땅만 때리는 타워를 두어요",fixwall:"다른 함정 둘 사이의 길",firegate:"공격하는 타워가 가장 많은 길목",turn:"공격하는 타워들 앞을 막 지난 길",flak:"성문 가까이. 나는 몹은 모두 성문으로 와요",sluice:"앞이 길게 뻗은 길의 곧은 두 칸. 떠밀린 몹이 타워들 앞을 다시 지나요",maker:"공격하는 타워들의 사거리를 막 지난 곧은 두 칸",heart:"어디든 곧은 두 칸. 다른 함정이 많을수록 좋아요"};
function reach(s,k){                               /* 위에서 본 사거리 그림 */
  var c=11,z=[],i,j,o=100,R=Math.max(.6,s.r),U=R>7?8:R>4.4?11:15;for(i=-9;i<=9;i++)for(j=-6;j<=6;j++){var d=Math.hypot(i,j);z.push('<rect x="'+(o+i*U-U/2+.7)+'" y="'+(66+j*U-U/2+.7)+'" width="'+(U-1.4)+'" height="'+(U-1.4)+'" fill="'+(i||j?d<=R+.05?d<(s.min||0)?"#ff7a6a55":"#ffb24a88":"#ffffff12":"#fff")+'"/>');}
  return '<svg viewBox="0 0 200 132" aria-hidden="true">'+z.join("")+'</svg>';}
function intro(S,k,i,all,nw){
  var z_=k.split("_"),b=SD.TK[k=z_[0]],s=SD.stat(S,k,b.dev?"":z_[1]||""),v=s.v,op=b.g||SD.isOpen(S,k),st=SD.ORDER.filter(function(m){return SD.MK[m].ans.indexOf(k)>=0;});
  return '<div class="tiB"><button class="ib" data-a="x" aria-label="닫기">'+ic("x")+'</button><div class="tiL"><canvas id="tiC"></canvas><span class="tiK">'+(op?nw?S.w>1?b.dev?"새 함정이 열렸어요":"새 타워가 열렸어요":"처음부터 쓸 수 있어요":b.dev?"함정 소개":"타워 소개":SD.OPEN[k]+"웨이브에 열려요")+'</span></div>'+
    '<div class="tiR"><small class="dvN">'+(b.dev?SHORT[k]:ds(k,v)+" · "+SHORT[k])+'</small><h2>'+nameOf(S,k,v)+'</h2><p class="jb">'+say(v?b[v].job:b.job,s)+'</p>'+
    (b.g?'<div class="rw"><span>조합식</span><div class="upl mts">'+SD.TRX.filter(function(x){return x.r===k;})[0].m.map(function(m){var a=mat(m);return '<i title="'+a.n+'">'+a.h+(m[0]>1?'<em>'+m[0]+'</em>':"")+'</i>';}).join("")+'</div></div>':b.dev?'<div class="rw"><span>둘을 합치면</span><div class="upl"><i>'+art(k,"up")+'</i><p><b>'+b.u.n+'</b>'+b.u.job+'<small>놓은 함정 위에 같은 함정을 끌어다 놓아요</small></p></div></div>':"")+(st.length?'<div class="rw"><span>강한 상대</span><div class="ms">'+st.map(function(m){return '<i>'+cut("mb_"+m)+'<em>'+SD.MK[m].n+'</em></i>';}).join("")+'</div></div>':"")+
    (CBK.some(function(c){return CBW[c].indexOf(k)>=0;})?'<div class="rw"><span>연계</span><div class="cbL">'+CBK.filter(function(c){return CBW[c].indexOf(k)>=0;}).map(function(c){var q=SD.CB[c];return '<p><b class="c_'+c+'">'+ic(q.ic)+q.n+'</b><span>'+q.a+'</span> + <span>'+q.b+'</span></p>';}).join("")+'</div></div>':"")+(nw&&SD.deb(S,k)?'<div class="rw"><span>이번에는</span><p class="spP">'+SPW[k]+'. 이번 웨이브 동안 힘도 넘쳐요</p></div>':"")+'<div class="rw"><span>약한 점</span><p class="bad">'+say(v?b[v].lose:b.bad,s)+'</p></div><div class="rw"><span>좋은 자리</span><p>'+SPOTS[k]+'</p></div>'+
    '<div class="rc"><div>'+reach(s,k)+'</div><div>'+(b.cost?'<div class="st2"><span>값</span><b>'+ic("coin")+b.cost+'</b></div>':"")+'<div class="st2"><span>'+(s.use?"쓰는 횟수":"사거리")+'</span><b>'+(s.use?s.use+"번":+s.r.toFixed(1)+"걸음")+'</b></div>'+(s.min?'<div class="st2"><span>못 쏘는 곳</span><b>바로 앞 '+s.min+'걸음</b></div>':"")+'<div class="st2"><span>지상 몹</span><b class="'+(s.gnd||s.ty==="aura"?"gd":"wd")+'">'+(s.ty==="aura"?"돕기만 함":s.gnd?"공격":"못 함")+'</b></div><div class="st2"><span>나는 몹</span><b class="'+(s.air||s.ty==="aura"?"gd":"wd")+'">'+(s.ty==="aura"?"돕기만 함":s.air?"공격":"못 함")+'</b></div></div></div>'+
    (b.a&&!v?'<p class="nt">같은 타워 둘을 합치면 <b>'+b.a.n+'</b>, <b>'+b.b.n+'</b> 가운데 하나가 돼요. 다른 타워와 합치면 특수가 나와요</p>':"")+
    '<button class="go" data-a="next"><span>'+(i+1<all?"다음":"알겠어요")+'</span>'+(all>1?'<em>'+(i+1)+' / '+all+'</em>':"")+'</button></div></div>';
}
/* 보스 안내: 이름, 하는 일, 막는 법 셋. 두 바퀴째부터는 덧붙는 성질도 */
function boss(S){var q=SD.bossOf(S.seed,S.w);if(!q)return "";var m=SD.MK[q.k];
  return '<div class="bsC"><div class="bsT"><span class="ar">'+cut(SV.mbn(q.k))+'</span><span><em>'+(m.nmd?m.ds:m.ds?"보스 · "+m.ds:"보스")+'</em><b>'+m.n+'</b></span></div><p>'+m.job+'</p>'+(q.k==="beet"&&SD.waveOf(S.seed,S.w).xl>=0?'<p class="bsX"><b>뚫릴 수 있는 길</b> '+["가운데","왼쪽","오른쪽","동쪽","서쪽 위","서쪽 아래","북쪽","북동쪽"][SD.waveOf(S.seed,S.w).xl]+'</p>':"")+(q.x?'<p class="bsX"><b>'+SD.TRAIT[q.x].n+'</b> '+SD.TRAIT[q.x].job+'</p>':"")+'<h4>막는 법</h4><ul>'+m.tip.map(function(t){return "<li>"+t+"</li>";}).join("")+'</ul></div>';}
/* 새 타워가 빛나는 웨이브: 왜 이 타워가 좋은지 한 줄 */
var SPW={beav:"눈토끼가 떼로 몰려와요. 비버의 포탄은 뭉친 무리를 한 번에 날려요",deer:"골렘의 얼음 갑옷이 유난히 두꺼워요. 순록은 그 갑옷을 녹여요",alp:"정령들이 서로를 크게 치유해요. 알파카 곁에서는 치유가 막혀요",racc:"눈토끼가 평소보다 빨라요. 너구리의 북소리가 발을 붙잡아요",ott:"부엉이 떼가 길을 무시하고 날아와요. 수달은 땅으로 끌어내려요"};
function spotC(S){var q=SD.SPOTW[S.w];if(!q)return "";
  return '<div class="spC"><span class="ar">'+art(q.k,"")+'</span><div><em>첫 출전 · '+ds(q.k,"")+'</em><b>'+SD.TK[q.k].n+'</b><p>'+SPW[q.k]+'</p><small>이번 웨이브 동안 힘이 넘쳐요. 첫 뽑기는 꼭 이 타워예요</small></div></div>';}
/* 도전 판의 다른 규칙 */
function chC(S){var c=SD.CHM[S.ch];return c?'<div class="spC chC"><span class="ar">'+ic(c.ic)+'</span><div><em>도전</em><b>'+c.n+'</b><p>'+c.job+'</p></div></div>':"";}
/* 눈보라가 부는 웨이브 */
/* 인페르노: 이번 웨이브의 용암 자리와 식히는 법 */
var LVI='<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="#d8612a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 36c5-5 8 3 13-1s8 4 13 0 7 2 10-1"/><path d="M24 7c5 6 9 10 9 15a9 9 0 0 1-18 0c0-5 4-9 9-15z"/></svg>';
function lavC(S){if(!SD.lavaOf(S.seed,S.w))return "";var t=S.w>=SD.HLP.lava.w0;
  return '<div class="spC"><span class="ar">'+LVI+'</span><div><em>인페르노</em><b>용암 넘침</b><p>점선으로 표시한 네 칸에 용암이 올라와요. 덮인 동안 그 칸의 유닛은 공격을 쉬어요</p><small>'+(t?"다섯 번 식히면 담금질 터가 되어, 그 위의 유닛이 10% 빨리 공격해요":"용암을 누르면 수비대장이 눈덩이를 던져요. 다섯 번이면 굳어요")+'</small></div></div>';}
function hrule(k){return k==="t"?'<p>이제 식힌 용암은 <b>담금질 터</b>가 돼요. 그 위에 선 유닛은 그 웨이브 동안 10% 빨리 공격해요.</p><p>용암이 올라올 네 칸은 준비할 때 점선으로 보여요. 센 유닛을 미리 세워 두고 수비대장이 빨리 식히면 이득이에요.</p>':
  '<p><b>용암 넘침</b> 웨이브마다 점선으로 표시한 네 칸에 용암이 올라와요. 덮인 동안 그 칸의 유닛은 공격을 쉬어요. 다치지는 않아요.</p><p><b>식히기</b> 용암을 누르거나 식히기 단추를 누르면 수비대장이 눈덩이를 던져요. 다섯 번이면 굳고, 부풀 때 식히면 아예 넘치지 않아요.</p><p><b>재바람</b> 재바람이 부는 웨이브에는 하늘 유닛의 사거리가 1칸 줄어요. 벽이나 길을 막는 유닛이 3칸 안에 있으면 괜찮아요.</p>';}
/* 식히기 단추: 용암이 부풀거나 덮은 동안에만 */
function cool(S){var L=S.lv;return S.ph==="def"&&L&&(L.st===1||L.st===2)?'<button class="by mg'+(S.h.cl?" on":"")+'" data-y="cool">'+ic("ball")+'<small>식히기</small><em>'+Math.min(5,Math.floor(L.n))+"/"+SD.HLP.lava.n+'</em><kbd>C</kbd></button>':"";}
function wx(S){if(!SD.wxNow(S))return "";if(SD.wxNow(S)==="ash")return '<div class="spC wxC"><span class="ar"><svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="#8a6fb8" stroke-width="3.4" stroke-linecap="round"><path d="M5 17h24a6 6 0 1 0-6-6M5 25h33a6 6 0 1 1-6 6M5 33h17a5 5 0 1 1-5 5"/></svg></span><div><em>날씨</em><b>재바람</b><p>하늘 유닛의 사거리가 1칸 줄어요. 벽이나 길을 막는 유닛이 3칸 안에 있으면 줄지 않아요</p><small>몹도 조금 느리게 걸어요</small></div></div>';
  return '<div class="spC wxC"><span class="ar"><svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="#5b8fd8" stroke-width="3.4" stroke-linecap="round"><path d="M5 17h24a6 6 0 1 0-6-6M5 25h33a6 6 0 1 1-6 6M5 33h17a5 5 0 1 1-5 5"/><path d="M39 12v8M35.5 14l7 4M42.500 14l-7 4" stroke-width="2.4"/></svg></span><div><em>날씨</em><b>눈보라</b><p>하늘 유닛의 사거리가 1칸 줄어요. 따뜻한 지원 유닛이나 화염 방사기가 3칸 안에 있으면 줄지 않아요</p><small>몹도 조금 느리게 걸어요</small></div></div>';}
/* 다음 공격의 상대와 우리 전투력 */
var ODN=["위험","비슷","여유"];
function pwr(S){var w=SD.nextOff(S.w),p=SD.power(S,S.ph==="plan"?S.off.U:null),f=SD.foePower(S.seed,w,S.ch),o=SD.odds(p,f);
  return '<span>'+(S.ph==="plan"||S.po?"이번 공격":w===S.w?"이번 웨이브 공격":w+"웨이브 공격")+'</span><span class="us_p">우리 <b>'+n(p)+'</b></span><span>상대 <b>'+n(f)+'</b></span>'+(p?'<em class="o'+o+'">'+ODN[o]+'</em>':"");}
/* 상대 진영의 특징 한 줄 */
function trait(S){var c={},w=SD.nextOff(S.w),t=0;SD.campOf(S.seed,w).B.forEach(function(b){c[b.k]=(c[b.k]||0)+1;});
  var L=[["nest",2,"수비병이 계속 나와요. 나는 수비병도 있으니 하늘을 쏘는 타워가 필요해요"],["cata",3,"포격이 많아요. 뭉치지 않게 두 조로 나누면 좋아요"],["bolt",3,"번개탑이 많아요. 뭉치지 않게 두 조로 나누면 좋아요"],["wall",2,"빙벽이 많아요. 갑옷을 녹이는 순록이 좋아요"],["bell",2,"밀어내는 종이 많아요. 멀리서 쏘는 타워가 좋아요"],["spire",3,"저격 탑이 많아요. 체력이 많은 타워를 앞세워요"],["beacon",2,"느리게 하는 등대가 많아요. 등대부터 부숴요"]].filter(function(q){return (c[q[0]]||0)>=q[1];}).sort(function(a,b){return c[b[0]]-c[a[0]];});
  if(L.length&&SD.hellW(w))return {nest:"구멍탄 꼬마와 그을음 박쥐가 계속 나와요. 하늘을 쏘는 타워가 필요해요",cata:"가마 포탑이 많아요. 떨어진 자리에 용암이 남으니 두 조로 나누면 좋아요",wall:"갈비 관문이 많아요. 갑옷을 녹이는 순록이 좋아요",beacon:"그을음 등대가 많아요. 등대부터 부숴요"}[L[0][0]]||L[0][2];
  return L.length?L[0][2]:"여러 탑이 고르게 섞여 있어요";}
/* 적 정보 */
function intel(S,tab,open,seen){
  var W=SD.waveOf(S.seed,S.w),by={},h='<div class="iH"><button data-t="mob"'+(tab==="mob"?' class="on"':"")+'>다가오는 적</button><button data-t="camp"'+(tab==="camp"?' class="on"':"")+'>공격할 성채</button></div>';
  if(tab==="mob"){
    W.sum.forEach(function(x){var b=by[x.k]||(by[x.k]={n:0,e:0,r:{}});b.n+=x.n;b.e+=x.e||0;var en=SD.EN[x.r];b.r[en]=(b.r[en]||0)+x.n;});
    h+='<div class="iL">'+(SD.turned(S.seed,S.w)?'<p class="ctr"><b>길이 바뀌었어요</b>이번 웨이브부터 몹이 다른 길로 와요. 바닥의 화살표를 보세요</p>':"")+chC(S)+boss(S)+wx(S)+lavC(S)+spotC(S)+SD.mobs.filter(function(k){return by[k];}).map(function(k){var m=SD.MK[k];
      return '<button class="mb'+(open===k?" on":"")+'" data-m="'+k+'"><span class="ar">'+cut(SV.mbn(k))+'</span><span class="tx"><b>'+m.n+(seen[k]?"":' <em>처음</em>')+'</b><span class="rt">'+Object.keys(by[k].r).map(function(r){return '<i class="r'+r+'">'+["가운데","왼쪽","오른쪽","동쪽","서쪽 위","서쪽 아래","북쪽","북동쪽"][r]+' '+by[k].r[r]+'</i>';}).join("")+(by[k].e?'<i class="el">'+ic("crown")+'정예 '+by[k].e+'</i>':"")+'</span></span><strong>×'+by[k].n+'</strong></button>'+
        (open===k?'<div class="mbd"><p>'+m.job+(by[k].e?'. 왕관을 쓴 정예는 체력이 '+SD.ELH+'배이고 돈을 더 줘요':"")+'</p><div class="an"><span>잘 막는 타워</span>'+m.ans.filter(function(a){return SD.isOpen(S,a);}).map(function(a){return '<i>'+art(a,"")+'</i>';}).join("")+'</div></div>':"");}).join("")+'</div>';
  }else{
    SD.campOf(S.seed,SD.nextOff(S.w)).B.forEach(function(b){(by[b.k]=by[b.k]||{n:0}).n++;});
    h+='<div class="iL"><p class="ctr"><b>'+SD.nextOff(S.w)+'웨이브 공격</b>'+trait(S)+'</p>'+Object.keys(SD.BK).filter(function(k){return by[k];}).map(function(k){var m=SD.bkOf(k,SD.nextOff(S.w));return '<button class="mb'+(open===k?" on":"")+'" data-m="'+k+'"><span class="ar">'+cut(SV.ebn(k,SD.nextOff(S.w)))+'</span><span class="tx"><b>'+m.n+'</b><span class="ds">'+m.job+'</span></span><strong>×'+by[k].n+'</strong></button>'+(open===k?'<div class="mbd"><p>'+m.ans+'</p></div>':"");}).join("")+'</div><p class="nt">'+SD.OFFE+'웨이브마다 보스를 막아 낸 뒤, 그때 서 있는 타워들이 치러 가요</p>';
  }
  return h;
}
function spawn(S){                                 /* 길마다 나오는 적 표: 3D 위에 띄움 */
  var W=SD.waveOf(S.seed,S.w),r={};var E={};W.sum.forEach(function(x){(r[x.r]=r[x.r]||{})[x.k]=(r[x.r][x.k]||0)+x.n;if(x.e)E[x.r+x.k]=1;});
  return Object.keys(r).map(function(q){return {r:+q,h:'<div class="sp">'+Object.keys(r[q]).map(function(k){return '<span'+(E[q+k]?' class="el"':'')+'>'+cut(SV.mbn(k))+'<b>'+r[q][k]+'</b></span>';}).join("")+'</div>'};});
}
/* 주인공 무기: 타워와 같은 돈으로 사서 골라 듦 */
function arms(S){
  return '<div class="arms"><h3>수비대장 무기</h3><p class="nt">타워를 사는 돈으로 무기도 사요. 산 무기는 다음 판에도 남아요. 방어 중에도 살 수 있고, 가진 무기끼리는 언제든 바꿔 들 수 있어요.</p><div class="aw">'+Object.keys(SD.WP).map(function(k){var w=SD.WP[k],own=S.own.indexOf(k)>=0,on=S.h.wp===k,no=!own&&S.money<w.c;
    return '<div class="awc'+(on?" on":"")+(own?"":" lk")+'"><span class="wi">'+ic(k)+'</span><div class="wt"><b>'+w.n+'</b><p>'+w.job+'</p><p class="rl">'+w.rl+'</p><div class="ws"><span>피해 <b>'+w.d+'</b></span><span>사거리 <b>'+w.r+'</b></span><span>간격 <b>'+w.iv+'초</b></span></div>'+(no?'<p class="sho">돈이 '+n(w.c-S.money)+' 모자라요</p>':"")+'</div>'+
      (on?'<span class="wo">'+ic("check")+'들고 있음</span>':own?'<button class="gb" data-w="'+k+'">들기</button>':'<button class="go" data-b="'+k+'"'+(no?" disabled":"")+'><span>사기</span><em>'+ic("coin")+w.c+'</em></button>')+'</div>';}).join("")+'</div></div>';
}
function trN(c){for(var k in SD.TR)if(SD.TR[k][c])return SD.TR[k][c].n;var q=SD.trOf("peng","eagl")[c];return q?q.n:"";}
/* 되돌릴 것의 이름 */
var SNN={merge:"합치기",up:"힘 보태기",swap:"바꾸기",bench:"부르기",dup:"합치기"};
function undoN(S){var h=S.hist[S.hist.length-1];if(!h)return "";var T=SD.TK;return h[0]==="place"?T[h[2]].n+" 세우기":h[0]==="move"?T[h[3]].n+" 옮기기":h[0]==="sell"?T[h[3]].n+" 돌려놓기":h[0]==="sup"?SD.SUP[h[1]].n+" 강화":h[0]==="snap"?(h[1]==="draw"?"타워 뽑기":SD.vt(h[3],h[4]).n+" "+SNN[h[1]]):h[0]==="fix"?T[h[5]].n+" 고치기":h[0]==="trait"?trN(h[3])+" 고르기":h[0]==="loon"?"열기구 부르기":SD.WP[h[1]].n+" 사기";}
function undo(S){return S.hist.length?'<button class="gb ub" data-a="undo">'+ic("back")+'<span>되돌리기<small>'+undoN(S)+'</small></span></button>':"";}
/* 강화 화면: 공용 강화, 주인공 무기, 연계 책, 조합표 */
function forge(S,k,o){
  var lv=SD.supOf(S,"a")+SD.supOf(S,"s")+SD.supOf(S,"r"),mx=SD.SUP.a.c.length+SD.SUP.s.c.length+SD.SUP.r.c.length;
  var L=[["sup","up","공용 강화",lv+" / "+mx],["hero",S.h.wp,"수비대장 무기",S.own.length+" / 5"],["rcp","merge","조합 책",((S.rc||[]).length+(S.tc||[]).length)+" / "+(RCN+SD.TRX.length)],["book","book","연계 책",(S.cb||[]).length+" / "+CBK.length]].map(function(q){
    return '<button class="fl hw'+(k===q[0]?" on":"")+'" data-k="'+q[0]+'"><span class="ar">'+ic(q[1])+'</span><span><b>'+q[2]+'</b><small>'+q[3]+'</small></span></button>';}).join("");
  return '<div class="fH"><h2>대장간</h2>'+undo(S)+'<div class="cn">'+ic("coin")+'<b>'+n(S.money)+'</b></div><button class="ib" data-a="close" aria-label="닫기">'+ic("x")+'</button></div><div class="fB"><div class="fL">'+L+'</div><div class="fR">'+(k==="book"?book(S):k==="rcp"?recipe(S,o):k==="hero"?arms(S):sup(S))+'</div></div>';
}
function sup(S){
  function p(k,l){return Math.round(SD.SUP[k].x*l*100);}
  return '<div class="two su"><h3>공용 강화</h3><p class="wr tq">'+ic("check")+'한 번 올리면 지금 있는 타워와 앞으로 놓을 타워 모두에게 들어요. 이 판이 끝날 때까지 이어져요</p><div class="suL">'+["a","s","r"].map(function(k){var q=SD.SUP[k],l=SD.supOf(S,k),m=q.c.length,c=q.c[l];
    return '<div class="suR"><span class="tkI">'+ic(q.ic)+'</span><div class="suT"><b>'+q.n+'</b>'+pips(l,m)+'<p>'+q.job.replace("{p}",Math.round(q.x*100))+'</p><div class="df"><span>지금</span><b>+'+p(k,l)+'%</b>'+(c?'<i>▸</i><b class="gd">+'+p(k,l+1)+'%</b>':"")+'</div></div>'+
      (c?'<button class="go" data-up="'+k+'"'+mny(S,c)+'><span>'+(l+1)+'단계</span><em>'+ic("coin")+c+'</em></button>':'<p class="gdt">'+ic("check")+'끝까지 올렸어요</p>')+'</div>';}).join("")+'</div><p class="nt">벽과 덫 같은 함정은 놓은 것을 눌러 하나씩 강화해요</p></div>';
}
/* 특성 카드 고르기 */
function pick(S,t){
  var cd=SD.cards(S,t),b=SD.TK[t.k],rk;if(!cd)return "";rk=S.money<cd.cost;
  return '<div class="mgB two pcB"><div class="mgH"><h3>'+SD.vt(t.k,t.v).n+'의 특성을 하나 골라요</h3><button class="ib" data-a="x" aria-label="닫기">'+ic("x")+'</button></div><p class="wr tq">'+ic("check")+'고른 특성은 이 타워 하나에만 들어요 '+pips(cd.i+1,SD.BUM)+'</p><div class="tcs">'+cd.c.map(function(c,i){var q=SD.trOf(t.k,t.v)[c];return '<button class="tk'+(q.v?" v":"")+'" data-tr="'+i+'"><span class="tkI">'+ic(q.ic)+'</span><b>'+q.n+'</b><p>'+q.job+'</p><em>'+(q.v?SD.vt(t.k,q.v).n+' 특성':'고르기')+'</em></button>';}).join("")+'</div><div class="tcF">'+(cd.full?'<button class="gb" data-a="reroll"'+(rk?" disabled":"")+'>'+ic("dice")+'다시 뽑기 <i>'+(cd.cost||"무료 "+S.rf)+'</i></button>':"")+'<span>나중에 와서 골라도 돼요. 그동안 카드는 그대로예요.</span></div>'+trs(t.k,t.tr,1)+'</div>';
}
/* 방어 중 사기: 뽑기(또는 손에 든 것), 공용 강화, 고를 특성 */
function buy(S,on){var h=S.hd,c=SD.heads(S),m=SD.capU(S),p=pend(S).length;
  return (h?'<button class="by hd'+(on?" on":"")+'" data-y="hand"><span class="ar">'+art(h.k,h.v)+'</span><small>'+(h.v?SD.GD[gr(h.k,h.v)].n:SHORT[h.k])+'</small></button>':[0,1].map(function(i){var c=SD.DR[i].c;return '<button class="by d'+i+(S.money<c?" no":"")+'" data-y="draw" data-h="'+i+'">'+ic("draw")+'<small>'+(i?"좋은 뽑기":"뽑기")+'</small><em>'+c+'</em><kbd>'+(i?"T":"R")+'</kbd></button>';}).join(""))+
    '<button class="by" data-y="shop">'+ic("coin")+'<small>사기</small></button><button class="by" data-y="sup">'+ic("up")+'<small>강화</small></button>'+(p?'<button class="by tr" data-y="pick">'+ic("aim")+'<small>특성</small><em>'+p+'</em></button>':"")+'<span class="hdN'+(c>=m?" f":"")+'">'+ic("guard")+cnt(S)+'</span>';}
/* 연계 책: 아직 못 찾은 것은 앞의 반만 보여 줌 */
var CBK=Object.keys(SD.CB),CBW={bash:["log","wal","beav"],steam:["flame","ice"],snap:["deer","ice"],crack:["net","roll","beav","wal"],dizzy:["peng","aa","ott","racc"]};
function book(S){var c=S.cb||[];
  return '<div class="two bk"><h3>연계 책</h3><p class="wr tq">'+ic("aim")+'앞선 공격이 남긴 상태를 다른 공격이 터뜨려요. 처음 찾아내면 돈 '+SD.CBS+'을 받아요</p><div class="cbs">'+CBK.map(function(k){var q=SD.CB[k],on=c.indexOf(k)>=0;
    return '<div class="cbR c_'+k+(on?"":" nf")+'"><span class="tkI">'+ic(on?q.ic:"lock")+'</span><div><b>'+(on?q.n:"아직 못 찾음")+'</b><p>'+q.a+' <i>+</i> '+(on?q.b:"???")+'</p>'+(on?'<small>'+q.job+'</small>':S.w<q.w?'<small>'+q.w+'웨이브쯤부터 만들 수 있어요</small>':"")+'</div><span class="cbA">'+CBW[k].slice(0,on?4:1).map(function(t){return art(t,"");}).join("")+'</span></div>';}).join("")+'</div></div>';}
/* 공격 준비: 들를 곳 줄(sel = 고른 칸) */
function pins(S,g,sel){
  var O=S.off,P=O.pin[g];
  return '<div class="pins g'+g+'"><span class="pe">출발</span>'+P.map(function(q,i){var b=typeof q==="number"?null:O.B.filter(function(x){return x.id===q;})[0];
    return '<i class="ar_"></i><button class="pc'+(sel===i?" on":"")+(b?" b":"")+'" data-p="'+i+'" aria-label="'+(i+1)+'번째 '+(b?SD.bkOf(b.k,S.w).n:"갈림길")+'"><em>'+(i+1)+'</em>'+(b?cut(SV.ebn(b.k,S.w)):ic("pin"))+'</button>';}).join("")+'<i class="ar_"></i><span class="pe z">'+cut(SV.ebn("citadel",S.w))+'성채</span></div>'+
    (P.length?'<div class="pk">'+(sel>=0&&sel<P.length?'<span>'+(sel+1)+'번째를</span><button class="tb" data-m="-1"'+(sel?"":" disabled")+'>앞으로</button><button class="tb" data-m="1"'+(sel<P.length-1?"":" disabled")+'>뒤로</button><button class="tb" data-m="0">'+ic("x")+'빼기</button>':'<span class="dim">번호를 누르면 순서를 바꾸거나 뺄 수 있어요</span>')+'</div>':"");
}
function plan(S,g,sel){
  var O=S.off,c=[0,0],un=SD.uncovered(O),far,ob;O.U.forEach(function(u){c[u.g]++;});
  far=O.B.filter(function(b){return SD.must(b)&&un.indexOf(b.id)>=0;}).length;ob=O.B.filter(function(b){return !SD.must(b);});var get=ob.filter(function(b){return un.indexOf(b.id)<0;}).length;
  return '<div class="pT"><div class="gs"><button class="g0'+(g===0?" on":"")+'" data-g="0">1조 <b>'+c[0]+'</b></button><button class="g1'+(g===1?" on":"")+'" data-g="1">2조 <b>'+c[1]+'</b></button></div>'+(O.pin[g].length?'<button class="tb" data-a="redo">'+ic("x")+'모두 지우기</button>':"")+'<button class="tb" data-a="forge">'+ic("up")+'강화·무기</button><button class="tb" data-a="back">'+ic("back")+'돌아가기</button></div>'+pins(S,g,sel)+
    '<div class="us">'+(S.w>=SD.LOONW&&SD.loons(S)<SD.LOONM?'<button class="un lo" data-a="loon"'+(S.money<SD.TK.loon.cost?" disabled":"")+' aria-label="비버 열기구 부르기">'+art("loon","")+'<b>+</b><em>'+ic("coin")+SD.TK.loon.cost+'</em></button>':"")+O.U.map(function(u){return '<button class="un g'+u.g+'" data-u="'+u.id+'">'+art(u.k,u.v)+'<i>'+(u.g+1)+'</i></button>';}).join("")+'</div>'+
    '<div class="pB"><p'+(far?' class="w"':"")+'>'+(!O.pin[g].length?"지도에서 들를 갈림길이나 건물을 차례로 눌러요. 사이 길은 저절로 이어져요.":far?ic("warn")+"길에서 먼 탑이 "+far+"개 있어요. 길 끝에 닿은 뒤 찾아가느라 시간이 걸려요.":"성채와 탑을 모두 부수면 이겨요. "+SD.OFFT+"초가 지나면 막판이에요.")+' <b class="ls_">지면 이 판이 끝나요.</b>'+(ob.length?' <b class="og">목표물 '+get+" / "+ob.length+'</b>':"")+'</p><button class="go big" data-a="go">'+ic("flag")+'<span>공격 시작</span></button></div>';
}
/* 새로 열린 기술 알림 */
function skNew(s){return '<div class="iT"><span class="ar sn">'+ic(s.k)+'</span><div><small class="dvN">새 기술이 열렸어요</small><b>'+s.n+'</b></div></div><p>'+s.job+'</p><p class="gdt">'+ic("check")+'공격 중에 단추를 누르고 도울 곳을 눌러요. 온기 '+s.c+', 한 전투에 '+s.u+'번</p>';}
function loonNew(){var t=SD.TK.loon;return '<div class="iT"><span class="ar">'+art("loon","")+'</span><div><small class="dvN">열기구를 부를 수 있어요</small><b>'+t.n+'</b></div></div><p>'+t.job+'</p><p>'+ic("warn")+t.bad+'</p><p class="gdt">'+ic("check")+'부대 옆의 + 단추로 불러요. 이번 공격에만 함께 가고, 한 번에 '+SD.LOONM+'대까지예요</p>';}
/* 공격 화면의 온기와 기술 단추(값은 game.js 가 고침) */
var SKC=["#ffd27a","#8ff6ff","#dfe6ff","#ff9a5c"],SKK=["Q","W","E","R"];
function skills(S){
  return '<div class="mpB"><span>온기</span><u><s></s>'+[25,50,75].map(function(x){return '<i style="left:'+x+'%"></i>';}).join("")+'</u><b></b></div><div class="skR">'+SD.SK.map(function(s,i){var lk=S.w<s.w;
    return '<button class="sk'+(lk?" lk":"")+'" data-s="'+i+'" style="--k:'+SKC[i]+'"><kbd>'+SKK[i]+'</kbd>'+ic(lk?"lock":s.k)+'<small>'+s.n+'</small>'+(lk?'<em class="lw">'+s.w+'웨이브에 열림</em>':'<em class="cs">'+s.c+'</em><span class="us_">'+Array(s.u+1).join("<i></i>")+'</span>')+'</button>';}).join("")+'</div>';
}
/* 방어 때: 온기와 든 무기의 기술 하나 */
function hskill(S){var s=SD.HS[S.h.wp];return '<div class="mpB"><span>온기</span><u><s></s><i style="left:'+s.c+'%"></i></u><b></b></div><div class="skR"><button class="sk hs" data-s="0" style="--k:#ffd27a"><kbd>Q</kbd>'+ic(S.h.wp)+'<small>'+s.n+'</small><em class="cs">'+s.c+'</em></button></div>';}
function bld(b,dm,w){var K=SD.bkOf(b.k,w||1);return '<div class="iT"><span class="ar">'+cut(SV.ebn(b.k,w||1))+'</span><div><b>'+K.n+'</b><small>'+(K.obj?"목표물 · ":"")+'체력 '+n(b.hp)+'</small></div></div><p>'+K.job+'</p><p class="gdt">'+ic("check")+K.ans+'</p>'+(K.d?'<div class="st"><span>한 번 피해</span><u><s style="width:'+Math.min(100,K.d*dm/1.2)+'%"></s></u><b>'+n(K.d*dm)+'</b></div><div class="st"><span>사거리</span><u><s style="width:'+K.r/9*100+'%"></s></u><b>'+K.r+'걸음</b></div>':"");}
/* 진 까닭 한 줄: 공격은 성채와 탑이 얼마나 남았나, 방어는 산장을 가장 많이 때린 몹과 그것을 잘 막는 타워 */
function whyL(S,off){
  var h="",o=S.off&&S.off.lost,b=S.bh||{},k=Object.keys(b).sort(function(p,q){return b[q]-b[p];})[0];
  if(off&&o)h='<span>'+(o.c?"성채가 "+o.c+"% 남았어요":"성채는 부쉈어요")+'</span>'+(o.n?'<span>남은 탑 '+o.n+'개</span>':"")+(o.ot?'<span>막판까지 버텼어요</span>':"");
  else if(!off&&k&&SD.MK[k])h=cut(SV.mbn(k))+'<span>산장을 가장 많이 때린 몹: '+SD.MK[k].n+'</span><i>'+SD.MK[k].ans.filter(function(a){return SD.isOpen(S,a);}).map(function(t){return art(t,"");}).join("")+'</i>';
  return h?'<p class="eW">'+h+'</p>':"";
}
/* 끝 화면의 우리 편: 합친 타워를 힘을 많이 보탠 것부터 여덟까지 */
function endT(S){return S.T.concat(S.off?S.off.U:[]).filter(function(t){return t.v;}).sort(function(a,b){return SD.gOf(b)-SD.gOf(a)||(b.b||0)-(a.b||0);}).slice(0,8).map(function(t){var g=SD.gOf(t);return '<span class="b_'+g+'">'+art(t.k,t.v)+gt(g)+'</span>';}).join("");}
/* 이번 판을 이끈 셋: 방어 때 준 피해의 몫 */
function topL(S){var D=S.dl||{},L=Object.keys(D).sort(function(a,b){return D[b]-D[a];}),all=L.reduce(function(s,k){return s+D[k];},0);if(!(all>0))return "";
  return '<div class="eT"><h4>이번 판을 이끈 편</h4>'+L.slice(0,3).map(function(k){var q=k.split(":"),h=k==="hero",v=q[1]||"",f=D[k]/all*100;
    return '<div class="eR"><span class="ar">'+(h?ic(S.h.wp):art(q[0],v))+'</span><div><b>'+(h?SD.NM[S.h.an]?SD.NM[S.h.an][0]:"수비대장":nm(q[0],v))+'</b><i><u style="width:'+Math.max(3,f/(D[L[0]]/all)).toFixed(1)+'%"></u></i></div><em>'+Math.max(1,Math.round(f))+'%</em></div>';}).join("")+'</div>';}
/* 다음에 노릴 것 하나: 거의 다 온 기록, 아니면 아직 만들지 못한 가장 낮은 등급의 조합 */
function nextL(S,best,w,fin){if(S.ch)return "";
  if(!fin&&best>w&&best-w<=5)return '<div class="eX"><span class="ar">'+ic("flag")+'</span><div><small>다음에 노려 볼 것</small><b>최고 기록까지 '+(best-w)+'웨이브</b></div></div>';
  var c=S.rc||[],L=SD.RX.filter(function(x){return c.indexOf(SD.UN[x.r].key)<0&&SD.UN[x.r].g<6;}).map(function(x){var u=SD.UN[x.r],p=SD.plan(S,x.r);return {x:x,u:u,p:p.all?p.n/p.all:1};}).sort(function(a,b){return a.u.g-b.u.g||a.p-b.p;}),q=L[0];if(!q)return "";
  return '<div class="eX b_'+q.u.g+'"><span class="ar nf">'+art(q.u.k,q.x.r)+'</span><div><small>다음에 노려 볼 조합</small><b>'+nm(q.u.k,q.x.r)+'</b><p>'+q.x.m.map(function(m){return gt(m[1])+mat(m).n+' <b>'+m[0]+'</b>';}).join('<i>+</i>')+'</p></div></div>';}
function newL(S){var L=(S.nrc||[]).map(function(r){var z=r.split("_"),u=SD.UN[z[1]];return {k:z[0],v:z[1],g:u?u.g:1};}).sort(function(a,b){return b.g-a.g;});return L.length?'<div class="eV"><h4>새로 알아낸 조합 <b>'+L.length+'</b></h4><div class="eU">'+L.slice(0,8).map(function(q){return '<span class="b_'+q.g+'">'+art(q.k,q.v)+gt(q.g)+'</span>';}).join("")+'</div></div>':"";}
/* 끝 */
function end(S,best,isNew,mine){
  var w=SD.cleared(S),off=S.why==="off",fin=S.why==="fin",inf=w>SD.FIN,c=SD.CHM[S.ch],nw=newL(S);
  return '<div class="eB">'+(c?'<p class="eC">'+ic(c.ic)+'도전 · '+c.n+'</p>':"")+'<small>'+(fin?c?"도전을 해냈어요":"고개를 끝까지 지켰어요":off?"공격대가 모두 쓰러졌어요":"산장을 지키지 못했어요")+'</small>'+(fin?"":whyL(S,off))+'<div class="eN"><b>'+w+'</b><span>'+(fin?"웨이브 완주":inf?"웨이브 돌파 · 무한 모드":"웨이브 돌파")+'</span></div>'+(isNew?'<p class="nw">'+ic("flag")+'새 최고 기록</p>':'<p class="nw o">내 최고 '+best+'웨이브</p>')+
    '<div class="eS"><div><b>'+n(S.st.kill)+'</b><span>잡은 몹</span></div><div><b>'+n(S.st.built)+'</b><span>세운 타워</span></div><div><b>'+Math.floor(S.play/60)+'<i>분</i></b><span>싸운 시간</span></div></div>'+
    topL(S)+(nw||'<div class="eU">'+endT(S)+'</div>')+nextL(S,best,w,fin)+
    '<div class="eA">'+(mine?'<button class="go" data-a="again">'+ic("play")+'<span>한 판 더</span></button><button class="gb" data-a="chl">'+(c?"다른 도전":"도전 고르기")+'</button>':"")+'<button class="gb" data-a="leave">나가기</button></div></div>';
}
function ask(t,d,y,no,warn){return '<div class="pl aB'+(warn?" wn":"")+'"><h3>'+t+'</h3><div class="aD">'+d+'</div><div class="aA"><button class="gb" data-y="0">'+(no||"아직이요")+'</button><button class="go" data-y="1"><span>'+y+'</span></button></div></div>';}
/* ───── 타워를 눌러 조합하기(사용자, 12-28) ─────
   고른 타워 t 로 만들 수 있는 상위 타워 목록(combos) → 하나를 누르면 재료 칸(slotsOf) → 칸마다 배치된 타워를 골라 채움(pool, canPut) → 조합하기.
   kind: rx 전용 조합식 | low 고급·특수(겹쳐 만드는 것) | add 상위끼리 더하기 | up 힘 보태기 | dup 같은 함정 둘. t 는 늘 한 칸에 들어가 있고 새 타워가 그 자리에 섬 */
function pool(S,e){var L=[];S.T.forEach(function(t){if(!SD.noMat(S,t))L.push({r:t.id,t:t});});if(S.hd)L.push({r:"@",t:S.hd});
  if(e.kind==="rx"){(S.bn||[]).forEach(function(t,i){L.push({r:"bn"+i,t:t});});}
  return L.sort(function(a,b){return (a.t.b||0)-(b.t.b||0)||(a.t.paid||0)-(b.t.paid||0);});}
function sumOf(S,e,t,o){return SD.sums(S,t,o).filter(function(q){return q.r===e.r&&!!q.up===(e.kind==="up");})[0];}
/* 재료 칸들: i 몇 번째 재료인지(전용 조합식), m [개수, 등급, 무엇] */
function slotsOf(S,e,t){var L=[];
  if(e.kind==="rx")ALLX.filter(function(x){return x.r===e.r;})[0].m.forEach(function(m,i){for(var c=0;c<m[0];c++)L.push({i:i,m:m});});
  else if(e.kind==="low"){var q=e.q.m;if(q.length<2)L=[{m:q[0]},{m:q[0]}];else{var a=SD.fits(t,q[0])?0:1;L=[{m:q[a]},{m:q[1-a]}];}}
  else L=[{t:1},{t:e.kind==="add"?2:1}];
  return L;}
/* 칸 j 에 o 를 넣을 수 있나 */
function canPut(S,e,t,L,P,j,o){var m=L[j].m;if(P.some(function(p,x){return p===o.r&&x!==j;}))return false;
  if(e.kind==="rx")return SD.fits(o.t,m)&&(!/~$/.test(m[2])||!L.some(function(s,x){var q=x!==j&&s.i===L[j].i&&P[x]&&SD.refOf(S,P[x]);return q&&q.t.k===o.t.k;}));
  if(o.t===t)return j===0;if(j!==1)return false;
  return e.kind==="dup"?o.t.k===t.k&&!o.t.u:!SD.TK[o.t.k].dev&&!!sumOf(S,e,t,o.t);}
function wideOf(m){return !m?0:/^#?\*$/.test(m[2])?2:/~$/.test(m[2])?3:SD.CL[m[2]]?1:0;}
/* 고른 타워만 넣은 처음 모습. 여러 칸에 맞으면 가장 까다로운 칸 */
function first(S,e,t){var L=slotsOf(S,e,t),P=L.map(function(){return null;}),b=0;if(e.kind==="rx"){b=-1;L.forEach(function(s,i){if(SD.fits(t,s.m)&&(b<0||wideOf(s.m)<wideOf(L[b].m)))b=i;});}if(b>=0)P[b]=t.id;return P;}
/* 빈칸을 가진 것으로 채움: 까다로운 칸부터, 덜 키운 타워부터 */
function fill(S,e,t,P){var L=slotsOf(S,e,t),O=pool(S,e);P=P.slice();L.map(function(s,i){return i;}).sort(function(a,b){return wideOf(L[a].m)-wideOf(L[b].m)||a-b;}).forEach(function(j){if(P[j])return;var o=O.filter(function(x){return x.r!==t.id&&canPut(S,e,t,L,P,j,x);})[0];if(o)P[j]=o.r;});return P;}
function got(P){return P.filter(Boolean).length;}
/* 두 타워(t 설 타워, o 끌어다 놓은 것 {r, t})가 함께 들어가는 전용 조합식들: [{e, P 채운 칸, full 재료가 다 있음}]. 다 갖춘 것, 등급이 낮은 것부터. 아직 모르는 히든은 뺌 */
function pairRx(S,t,o){var rc=(S.rc||[]).concat(S.tc||[]),R=[];if(!t||!o||!o.t||SD.noMat(S,t)||o.t!==S.hd&&SD.noMat(S,o.t))return R;
  ALLX.forEach(function(x){if(!x.m.some(function(m){return SD.fits(t,m);})||!x.m.some(function(m){return SD.fits(o.t,m);}))return;var u=un_(x.r);if(u.g>5&&rc.indexOf(u.key)<0)return;
    var e={kind:"rx",r:x.r,k:u.k,v:u.dev?"":x.r,g:u.g,kn:1},L=slotsOf(S,e,t),b=null,bw=1e9;if(SD.plan(S,x.r).taken)return;
    L.forEach(function(p,i){if(!SD.fits(t,p.m))return;L.forEach(function(q,j){if(i===j||!SD.fits(o.t,q.m)||p.i===q.i&&/~$/.test(p.m[2])&&t.k===o.t.k)return;var w=wideOf(p.m)+wideOf(q.m);if(w<bw){bw=w;b=[i,j];}});});
    if(!b)return;var P=L.map(function(){return null;});P[b[0]]=t.id;P[b[1]]=o.r;P=fill(S,e,t,P);e.id="rx:"+x.r;e.all=P.length;e.have=got(P);R.push({e:e,P:P,full:e.have===e.all});});
  return R.sort(function(a,b){return (b.full?1:0)-(a.full?1:0)||a.e.all-a.e.have-(b.e.all-b.e.have)||a.e.g-b.e.g;});}
function kxb(e,at,x){var ok=x?x.ok:e.have===e.all&&!e.tk;return '<button class="kxb b_'+e.g+(ok?" ok":"")+(e.tk?" tk_":"")+'" '+at+'><span class="ar'+(e.kn?"":" nf")+'">'+art(e.k,e.v)+'</span><b>'+(e.kn||e.g<6?nm(e.k,e.v==="up"?"u":e.v):'<span class="gn g_6">???</span>')+'</b><small>'+(e.kind==="up"?"힘 보태기":SD.GD[e.g].n)+'</small><i>'+(e.tk?"있음":x&&x.why!=="hid"&&x.gold&&x.why!=="shut"?ic("coin")+(x.gold>9999?Math.round(x.gold/1000)+"천":x.gold):ok?ic("check"):e.have+"/"+e.all)+'</i></button>';}
function combos(S,t){var L=[],rc=(S.rc||[]).concat(S.tc||[]),dev=SD.TK[t.k].dev,O=pool(S,{}).filter(function(o){return o.t!==t;}),seen_={};
  function add(e){e.id=e.kind+":"+e.r;var P=fill(S,e,t,first(S,e,t));e.all=P.length;e.have=got(P);L.push(e);}
  ALLX.forEach(function(x){if(!x.m.some(function(m){return SD.fits(t,m);}))return;var u=un_(x.r);add({kind:"rx",r:x.r,k:u.k,v:u.dev?"":x.r,g:u.g,kn:u.g<6||rc.indexOf(u.key)>=0,tk:SD.plan(S,x.r).taken});});
  if(dev){if(!t.u&&!SD.TK[t.k].g)add({kind:"dup",r:t.k,k:t.k,v:"up",g:1,kn:1});}
  else{lows().forEach(function(q){if(!q.m.some(function(m){return SD.fits(t,m);})||q.g===1&&t.v)return;seen_[q.key]=1;add({kind:"low",q:q,r:q.key,k:q.k,v:q.v,g:q.g,kn:rc.indexOf(q.key)>=0});});
    O.forEach(function(o){if(SD.TK[o.t.k].dev)return;SD.sums(S,t,o.t).forEach(function(r){var z=r.r.split("_"),v=z[1]||"";if(r.up){if(!seen_.up){seen_.up=1;add({kind:"up",r:r.r,k:z[0],v:v,g:gr(z[0],v),kn:1});}}else if(!seen_[r.r]){seen_[r.r]=1;add({kind:"add",r:r.r,k:z[0],v:v,g:gr(z[0],v),kn:1});}});});}
  return L.sort(function(a,b){return (b.have===b.all&&!b.tk?1:0)-(a.have===a.all&&!a.tk?1:0)||(a.tk?1:0)-(b.tk?1:0)||(a.kind==="up"?1:0)-(b.kind==="up"?1:0)||b.have/b.all-a.have/a.all||a.g-b.g;});}
/* 목록 한 줄 */
function strip(S,t){var L=combos(S,t),n_=L.filter(function(e){return e.kind==="add"||e.kind==="up"?e.have===e.all&&!e.tk:plOf(S,mkR(e),null,t.id).ok;}).length;if(!L.length)return "";
  return '<div class="kxl"><h5>'+(SD.TK[t.k].dev?"만들 수 있는 상위 함정":"만들 수 있는 상위 타워")+(n_?' <em>'+n_+'</em>':"")+'</h5><div class="kxr">'+L.map(function(e){return kxb(e,'data-ce="'+e.id+'"',e.kind==="add"||e.kind==="up"?null:plOf(S,mkR(e),null,t.id));}).join("")+'</div></div>';}
function feeOf(S,e,t,P){if(e.kind==="rx")return SD.plan(S,e.r).fee;if(e.kind==="dup"||e.kind==="up")return 0;var o=P[1]&&SD.refOf(S,P[1]),q=o&&sumOf(S,e,t,o.t);return q?q.fee:0;}
/* 재료 칸 창. c: {t 타워 id, e 고른 조합, p 칸마다 넣은 것, s 고르는 칸} */
function craft(S,c){var t=S.T.filter(function(q){return q.id===c.t;})[0],e=c.e;if(!t)return "";
  var L=slotsOf(S,e,t),P=c.p,O=pool(S,e),s=c.s,df=S.ph==="def",full=got(P)===L.length,fee=feeOf(S,e,t,P),dev=SD.TK[t.k].dev,sl=L[s],m=sl&&sl.m,
    C=sl&&!P[s]&&e.kn?O.filter(function(o){return o.r!==t.id&&canPut(S,e,t,L,P,s,o);}):[],more=e.kn&&!full&&got(fill(S,e,t,P))>got(P),u=e.kind==="rx"&&un_(e.r),
    why=e.tk?(dev?"이미 있어요":"이미 함께해요"):!full?"":S.money<fee?"돈이 "+n(fee-S.money)+" 모자라요":"";
  var h='<div class="kxh"><button class="ib" data-ka="list" aria-label="목록으로">'+ic("back")+'</button><span class="ar'+(e.kn?"":" nf")+'">'+art(e.k,e.v)+'</span><div><b>'+(e.kn||e.g<6?nm(e.k,e.v==="up"?"u":e.v):'<span class="gn g_6">???</span>')+gt(e.g)+'</b><small>'+(e.kind==="up"?"같은 타워의 힘을 보태 더 세져요":u&&u.big?"한가운데에 서요":"누른 "+(dev?"함정":"타워")+" 자리에 서요")+(df?" · 시간 멈춤":"")+'</small></div><button class="ib" data-ka="x" aria-label="닫기">'+ic("x")+'</button></div>';
  h+='<div class="kxs">'+L.map(function(q,j){var o=P[j]&&SD.refOf(S,P[j]);
    if(o)return '<button class="kxo f'+(P[j]===c.t?" me":"")+'" data-ks="'+j+'"><i class="ar">'+art(o.t.k,o.t.u?"up":o.t.v)+'</i><em>'+nm(o.t.k,o.t.u?"u":o.t.v)+'</em><u>'+(P[j]===c.t?"고른 타워":ic("check")+"넣음")+'</u></button>';
    var a=e.kn&&q.m?mat(q.m):null,k_=e.kn?O.filter(function(x){return x.r!==t.id&&canPut(S,e,t,L,P,j,x);}).length:0;
    return '<button class="kxo'+(j===s?" on":"")+(e.kn&&!k_?" no":"")+'" data-ks="'+j+'"><i class="ar">'+(a?a.h:'<i class="cl_">?</i>')+'</i><em>'+(a?gt(q.m[1])+(q.m[2]==="*"&&e.kind==="low"?"다른 동물":a.n):e.kn?e.kind==="up"?"같은 타워":e.kind==="dup"?"같은 함정":"짝이 되는 타워":"???")+'</em><u>'+(!e.kn?"골라 봐요":k_?k_+(dev?"개 있어요":"마리 있어요"):"없어요")+'</u></button>';}).join("")+'</div>';
  if(!e.kn)h+='<p class="hnt">'+(e.kind==="rx"?SD.HINT[e.r]:(e.g===1?"같은 일반 타워 둘을 합쳐 보세요":LHN[e.q.c]+(e.q.q===3?". 하나는 고급으로":"")))+'<br>지도에서 타워를 눌러 맞춰 봐요</p>';
  else if(C.length)h+='<div class="kxc">'+C.map(function(o){return '<button data-kc="'+o.r+'"><i class="ar">'+art(o.t.k,o.t.u?"up":o.t.v)+'</i>'+(o.t.b?pips(o.t.b,SD.BUM):"")+'<small>'+(o.r==="@"?"뽑은 것":/^bn/.test(o.r)?"기다림":SD.TK[o.t.k].dev?SD.TK[o.t.k].n:SD.vt(o.t.k,o.t.v).n)+'</small></button>';}).join("")+'</div>';
  else if(m&&!P[s]){var go=goOf(m),w=m[2].replace("#",""),bk=m[1]===0&&SD.TK[w]&&!SD.TK[w].g&&SD.isOpen(S,w)?w:"";
    h+='<div class="kxn"><p>'+ic("warn")+'이 재료가 아직 없어요</p>'+(bk?'<button class="gb" data-ka="buy" data-k="'+bk+'"'+(SD.TK[bk].cost>S.money?" disabled":"")+'>사러 가기 '+ic("coin")+SD.TK[bk].cost+'</button>':"")+
      (m[2].charAt(0)==="#"||m[1]>3?"":S.hd?'<button class="gb" data-ka="hand">뽑은 타워 먼저 세우기</button>':'<button class="gb" data-ka="draw" data-h="0"'+(S.money<SD.DR[0].c?" disabled":"")+'>'+ic("draw")+'뽑기 '+ic("coin")+SD.DR[0].c+'</button>')+(go?'<button class="gb" data-ka="how" data-go="'+go+'">'+ic("book")+'만드는 법</button>':"")+'</div>';}
  else if(!full)h+='<div class="kxn"><p>'+ic("warn")+"짝이 되는 "+(dev?"함정이":"타워가")+' 아직 없어요</p></div>';
  h+='<div class="kxf">'+(more?'<button class="gb" data-ka="fill">한 번에 채우기</button>':"")+'<button class="go" data-ka="go"'+(full&&!why?"":" disabled")+'><span>'+(why||(full?"조합하기":(L.length-got(P))+"칸 더 채워요"))+'</span>'+(full&&!why&&fee?'<em>'+ic("coin")+fee+'</em>':"")+'</button></div>';
  return h;}
/* 방어 중에 고른 타워: 이름, 옮기기·바꾸기(함정은 합치기·고치기), 만들 수 있는 상위 타워 */
function sel(S,t,ma){var d=SD.TK[t.k],v=t.v||(t.u?"u":""),fx=d.dev?SD.fixCost(Object.assign({},t,{kp:1})):0,nr=d.dev&&SD.nearMob(S,t);
  return '<div class="kxh"><span class="ar">'+art(t.k,d.dev&&t.u?"up":t.v)+'</span><div><b>'+nm(t.k,v)+(d.dev&&gr(t.k,v)<1?"":gt(gr(t.k,v)))+'</b><small>'+(nr?"몹이 가까이 있어 손볼 수 없어요":ds(t.k,t.v))+(t.b?pips(t.b,SD.BUM):"")+'</small></div><button class="ib" data-ka="x" aria-label="닫기">'+ic("x")+'</button></div><div class="kxf">'+
    (d.dev?(t.u||d.g?"":'<button class="gb" data-ka="dup"'+(nr||S.money<d.cost?" disabled":"")+'>하나 더 사서 합치기 '+ic("coin")+d.cost+'</button>')+(fx?'<button class="gb" data-ka="fix"'+(nr||S.money<fx?" disabled":"")+'>고치기 '+ic("coin")+fx+'</button>':"")
      :'<button class="gb mv_'+(ma?" on":"")+(SD.shiftNo(S,t)?" no":"")+'" data-ka="mv">'+ic("hop")+(ma?"옮길 칸을 눌러요":"옮기기")+'</button>'+(!t.v&&S.sw!==S.w?'<button class="gb" data-ka="swp"'+(S.money<SD.SWAPC||SD.mergeNo(S,t)?" disabled":"")+'>'+ic("swap")+'바꾸기 '+ic("coin")+SD.SWAPC+'</button>':""))+'</div>'+strip(S,t);}
/* ───── 한 번에 조합하기(사용자 2026-12-28): 만들 것을 고르면 재료를 저절로 채우고, 칸만 고름. 셈은 make.js, 하는 일은 engine.js 의 makeIt ─────
   c {r 만들 것, pk 칸마다 사람이 정한 것, me 꼭 넣을 타워, s 바꾸려고 연 칸, put 자리 고르는 중, from 온 곳} */
var PLC={k:"",m:{},t:0,P:{}};
function plOf(S,r,pk,me){var k=[S.w,S.ph,S.money,S.T.length,S.nid,S.hist.length,(S.rc||[]).length,S.hd?1:0].join(),q=r+"|"+(me||"")+"|"+JSON.stringify(pk||0),n=Date.now();if(PLC.k!==k||n-PLC.t>500)PLC={k:k,m:{},t:n,P:{}};return q in PLC.m?PLC.m[q]:PLC.m[q]=SD.mk.plan(S,r,pk,me,PLC.P);}
function mkR(e){return e.kind==="dup"?"#"+e.k:e.kind==="low"&&SD.UN[e.v]?e.v:e.r;}
function mkName(x){return x.g===6&&!x.kn?'<span class="gn g_6">???</span>':nm(x.k,x.dev?x.u?"u":"":x.v);}
function mkNo(S,x){return {tk:x.dev?"이미 있어요":"이미 함께해요",hid:x.g===6?"재료를 모두 모으면 만들 수 있어요":"한 번 얻으면 재료가 보여요",shut:"아직 열리지 않은 재료가 있어요",sp:x.dev&&SD.TK[x.k].span?"곧은 길 두 칸이 비어야 해요":"놓을 자리가 없어요",gold:"돈이 "+n(x.gold-S.money)+" 모자라요"}[x.why]||"";}
function unkn(p){return p.buy1&&p.kn===0;}
function mk(S,c){var x=plOf(S,c.r,c.pk,c.me);if(!x)return "";var df=S.ph==="def",hid=x.why==="hid",h;
  h='<div class="kxh"><button class="ib" data-ma="back" aria-label="뒤로">'+ic("back")+'</button><span class="ar'+(x.kn?"":" nf")+'">'+art(x.k,x.u?"up":x.v)+'</span><div><b>'+mkName(x)+gt(x.g)+'</b><small>'+(x.big?"한가운데에 서요":x.dev?"함정":ds(x.k,x.v))+(df?" · 시간 멈춤":"")+'</small></div>'+
    '<button class="ib pin'+(S.tgt===c.r?" on":"")+'" data-ma="pin" aria-label="'+(S.tgt===c.r?"목표 풀기":"목표로 정하기")+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4h11l-2.500 4L17 12H8v9z"/></svg></button><button class="ib" data-ma="x" aria-label="닫기">'+ic("x")+'</button></div>';
  if(c.put)return h+'<p class="kxp">'+ic("hop")+'어디에 둘까요? <b>밝은 칸</b>을 누르세요</p><div class="kxf"><button class="gb" data-ma="unput">다시 고르기</button><button class="go" data-ma="home"><span>추천 자리에 두기</span></button></div>';
  h+='<div class="kxs">'+x.S.map(function(s,j){var on=j===c.s?" on":"",a=mat(s.m),m=gt(s.m[1])+(s.m[2]==="*"&&x.g===2?"다른 동물":a.n);
    if(hid)return '<span class="kxo"><i class="ar"><i class="cl_">?</i></i><em>???</em><u>&nbsp;</u></span>';
    if(s.e){var t=s.e.t;return '<button class="kxo f'+on+(s.e.id===c.me?" me":"")+'" data-ms="'+j+'"><i class="ar">'+art(t.k,t.u?"up":t.v)+'</i>'+(t.b?pips(t.b,SD.BUM):"")+'<em>'+nm(t.k,t.u?"u":t.v)+'</em><u>'+(s.e.id===c.me?"고른 타워":s.e.at==="hd"?"뽑은 것":s.e.at==="bn"?"기다리던 것":ic("check")+"맵에 있음")+'</u></button>';}
    if(!s.p)return '<button class="kxo no'+on+'" data-ms="'+j+'"><i class="ar">'+a.h+'</i><em>'+m+'</em><u>아직 없어요</u></button>';
    var p=s.p,uk=unkn(p);return '<button class="kxo g'+on+'" data-ms="'+j+'"><i class="ar">'+(uk?a.h:art(p.k,p.u?"up":p.v))+'</i><em>'+(uk?m:p.g===1&&!p.dev?gt(1)+SD.kin(p.k):nm(p.k,p.u?"u":p.v))+'</em><u>'+(p.leaf||p.buy1?"사기 ":"만들기 ")+(p.c>999?"":ic("coin"))+n(p.c)+'</u></button>';}).join("")+'</div>';
  if(hid)h+='<p class="hnt">'+(x.g===6?SD.HINT[x.r]:LHN[SD.UN[x.r].c]+(SD.UN[x.r].q===3?". 하나는 고급으로":""))+'</p>';
  else if(c.s!=null&&x.S[c.s]){var s=x.S[c.s],W=SD.mk.swaps(S,x,c.s),P2=Object.assign({},c.pk);P2[c.s]="$";var x2=plOf(S,c.r,P2,s.e&&s.e.id===c.me?null:c.me),b2=x2&&x2.S[c.s].p;
    h+='<div class="kxc">'+W.map(function(o){return '<button data-mc="'+o.id+'"'+(s.e&&s.e.id===o.id?' class="on"':"")+'><i class="ar">'+art(o.t.k,o.t.u?"up":o.t.v)+'</i>'+(o.t.b?pips(o.t.b,SD.BUM):"")+'<small>'+(o.at==="hd"?"뽑은 것":SD.TK[o.t.k].dev?SD.TK[o.t.k].n:SD.vt(o.t.k,o.t.v).n)+'</small></button>';}).join("")+
      (b2?'<button data-mc="$" class="bu'+(c.pk[c.s]==="$"?" on":"")+'"><i class="ar">'+ic("coin")+'</i><small>사기 '+b2.c+'</small></button>':"")+(!W.length&&!b2?'<p class="nt">이 칸에 넣을 것이 없어요</p>':"")+'</div>';}
  else if(x.buy.length)h+='<p class="kxb_"><span>사는 것</span>'+x.buy.map(function(b){var uk=unkn({buy1:1,kn:b.g===2&&!b.dev&&!SD.mk.known(S,b.r)?0:1});return '<i title="'+(uk?SD.GD[b.g].n:"")+'">'+(uk?'<i class="cl_">?</i>':art(b.k,b.u?"up":b.v))+(b.n>1?"×"+b.n:"")+' <em>'+b.c+'</em></i>';}).join("")+'<i>합치는 값 <em>'+n(x.gold-x.buy.reduce(function(a,b){return a+b.c;},0))+'</em></i>'+'</p>';
  var why=mkNo(S,x);h+='<div class="kxf"><button class="go" data-ma="go"'+(why?" disabled":"")+'><span>'+(why||"조합하기")+'</span>'+(hid||x.why==="tk"||x.why==="shut"?"":'<em>'+ic("coin")+n(x.gold)+'</em>')+'</button></div>';
  return h;}
/* 정해 둔 목표: 맨 위에 늘 보임 */
function goal(S){if(!S.tgt)return "";var x=plOf(S,S.tgt);if(!x)return "";var ok=x.ok;return '<button class="gT_'+(ok?" ok":"")+'" data-tgt="1" aria-label="목표 조합 보기"><span class="ar">'+art(x.k,x.u?"up":x.v)+'</span><span><b>'+mkName(x)+'</b><small>'+(x.why==="hid"?"목표":x.why==="tk"?"이미 있어요":ok?ic("check")+"만들 수 있어요":x.why==="gold"?ic("coin")+n(x.gold-S.money)+" 더":mkNo(S,x))+'</small></span></button>';}
/* 방어 중에 되돌리기 */
function unmkS(S){var u=S.ud,t=S.T.filter(function(q){return q.id===u.id;})[0];return "조합 되돌리기 · "+(t.mg?SD.UNT:Math.max(1,Math.ceil(SD.UNT-(S.t-u.at))))+"초";}
function unmk(S){return '<button class="gb ub" data-a="unmake">'+ic("back")+'<span>되돌리기<small>조합 되돌리기</small></span></button>';}
window.SU={pics:pics,mk:mk,mkR:mkR,plOf:plOf,goal:goal,unmk:unmk,unmkS:unmkS,cool:cool,cnt:cnt,hrule:hrule,combos:combos,pairRx:pairRx,strip:strip,craft:craft,sel:sel,first:first,fill:fill,pool:pool,slotsOf:slotsOf,canPut:canPut,pwr:pwr,merge:merge,swap:swap,look:look,nm:nm,gt:gt,ready:ready,pick:pick,buy:buy,pend:pend,intro:intro,ic:ic,n:n,cut:cut,art:art,nameOf:nameOf,pips:pips,tray:tray,info:info,intel:intel,spawn:spawn,forge:forge,arms:arms,undo:undo,undoN:undoN,plan:plan,skills:skills,hskill:hskill,loonNew:loonNew,skNew:skNew,SKC:SKC,bld:bld,end:end,ask:ask};
})();
