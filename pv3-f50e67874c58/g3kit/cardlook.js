/* 카드 게임 공용 꾸미기 목록(원카드·홀덤·블랙잭·프리셀·스파이더).
   서버 물건 종류는 그대로 두고(산 것·업적 보상 그대로), 화면에서만 한 목록으로 묶습니다.
   - 뒷면 cback: 원카드 뒷면(cback) + 스파이더 뒷면(spback)
   - 앞면 cface: 원카드 앞면(cface) + 프리셀 앞면(fcface) + 스파이더 앞면(spface)
   - 탁자 cdtable: 프리셀 탁자(fctable) + 스파이더 탁자(sptable)  ※ 프리셀·스파이더에서만 씀
   프리셀과 스파이더는 같은 무늬(data.k)를 따로 팔았기 때문에 같은 무늬는 한 칸으로 합칩니다.
   둘 중 하나만 가져도 '가진 것'이고, 장착은 가진 쪽 물건으로 합니다. */
(function(){
  "use strict";
  var SLOT={cback:"cback",spback:"cback",cface:"cface",fcface:"cface",spface:"cface",fctable:"cdtable",sptable:"cdtable"};
  var KINDS=Object.keys(SLOT);
  /* 같은 칸에서 먼저 보일 차례: 원래 공용 물건 → 프리셀 → 스파이더 */
  var ORD={cback:0,cface:0,fcface:1,fctable:1,spback:2,spface:2,sptable:2};
  var ACH={fc_clear_50:"프리셀 업적 ‘쉰 번의 정리’",fc_fast2:"프리셀 업적 ‘번개 손’",fc_wins_10:"프리셀 업적 ‘카드 탁자의 주인’",
    sp_clear_50:"스파이더 업적 ‘쉰 판 풀기’",sp_four_clear:"스파이더 업적 ‘네 무늬 정복’",sp_wins_10:"스파이더 업적 ‘거미줄의 주인’",sp_fast5:"스파이더 업적 ‘오 분 거미줄’"};
  var KRE=/^[a-z]{2,12}$/;
  function kOf(it){var d=it&&it.data;return d&&typeof d.k==="string"&&KRE.test(d.k)?d.k:null;}
  /* rows: items 표에서 읽은 줄(id,kind,name,price,sort,data). 돌려주는 것: {items:[대표 물건], byId:{어떤 id든: 대표}} */
  function build(rows){
    rows=(rows||[]).filter(function(r){return r&&SLOT[r.kind];}).slice();
    rows.sort(function(a,b){return (ORD[a.kind]-ORD[b.kind])||((+a.sort||0)-(+b.sort||0));});
    var by={},items=[],group={};
    rows.forEach(function(r){
      var slot=SLOT[r.kind],k=kOf(r),key=k&&r.kind!=="cback"&&r.kind!=="cface"?slot+":"+k:"id:"+r.id,g=group[key];
      if(!g){g=group[key]={id:r.id,kind:r.kind,slot:slot,name:r.name,price:r.price,sort:r.sort,data:r.data,ids:[r.id],rows:[r]};items.push(g);}
      else{g.ids.push(r.id);g.rows.push(r);}
      by[r.id]=g;
    });
    /* 다시 차례: 원래 공용 물건 먼저, 그다음 합친 무늬(사는 값 순, 보상은 끝) */
    items.sort(function(a,b){var oa=ORD[a.kind]?1:0,ob=ORD[b.kind]?1:0;return (oa-ob)||((+a.sort||0)-(+b.sort||0));});
    return {items:items,byId:by};
  }
  function canon(map,id){var g=id&&map.byId[id];return g?g.id:null;}
  function owns(g,owned){if(!g)return false;for(var i=0;i<g.ids.length;i++)if(owned[g.ids[i]])return true;return false;}
  function ownId(g,owned){if(!g)return null;for(var i=0;i<g.ids.length;i++)if(owned[g.ids[i]])return g.ids[i];return null;}
  /* 사는 물건: 값이 있고 보상 조건이 없는 쪽 */
  function buyRow(g){if(!g)return null;for(var i=0;i<g.rows.length;i++){var r=g.rows[i],d=r.data||{};if(r.price>0&&!d.lv&&!d.ach&&!+d.rg&&!d.rd)return r;}return null;}
  function why(r){var d=r.data||{};
    if(d.ach)return ACH[d.ach]||"업적 보상";
    if(+d.rg)return "요트 로그라이크 "+d.rg+"스테이지";
    if(+d.lv)return "레벨 "+d.lv+" 보상";
    if(d.rd)return "원정대 보상";
    return "특별 보상";}
  /* 상점 칸 상태. eqId는 지금 장착한 대표 id(없으면 null), id가 ""면 기본 */
  function state(map,owned,id,eqId){
    var eq=(eqId||"")===(id||"");
    if(!id)return {st:eq?"eq":"own",txt:"기본",def:true};
    var g=map.byId[id];if(!g)return {st:"none",txt:""};
    if(owns(g,owned))return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:g,own:ownId(g,owned)};
    var b=buyRow(g);if(b)return {st:"buy",txt:b.price+"P",it:g,buy:b.id,price:b.price};
    var seen={},t=[];g.rows.forEach(function(r){var w=why(r);if(!seen[w]){seen[w]=1;t.push(w);}});
    /* txt: 목록 칸에 짧게, full: 단추에 모두 */
    return {st:"rew",txt:t[0]+(t.length>1?" 외":""),full:t.join(" 또는 "),it:g};
  }
  window.G3CL={KINDS:KINDS,SLOT:SLOT,build:build,canon:canon,owns:owns,ownId:ownId,state:state};
})();
