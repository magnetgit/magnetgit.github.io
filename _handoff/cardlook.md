# 카드 게임 꾸미기 함께 쓰기 인계 (2026-12-17 시작, 미리보기만)

## 왜
- 원카드·홀덤·블랙잭은 원래 카드 뒷면(cback)·앞면(cface)을 profiles.eq_cback/eq_cface 하나로 같이 씀(그림은 onecard/cards.js 의 OCARD).
- 프리셀·스파이더는 따로 만든 물건(fctable·fcface / sptable·spback·spface, data {k:"navy"} 처럼 이름만)을 g3_equip 의 게임별 자리에 장착해서 다른 카드 게임과 따로 놀았음. 프리셀과 스파이더끼리도 같은 무늬를 따로 팔았음.

## 바꾼 것 (pv3-f50e67874c58 만)
- `g3kit/cardlook.js`(window.G3CL): 물건 목록을 한 칸씩으로 합침. 뒷면 = cback+spback, 앞면 = cface+fcface+spface, 탁자 = fctable+sptable(프리셀·스파이더만).
  프리셀·스파이더의 같은 무늬(data.k)는 한 칸, 둘 중 하나만 가져도 '가진 것', 장착은 가진 쪽 id 로, 살 때는 값 있는 쪽(프리셀 id 먼저).
  업적 보상 무늬는 두 업적 중 하나만 받아도 됨(목록엔 '… 외', 단추엔 전부).
- `onecard/cards.js`: data.k 무늬(big·retro·pastel·ink·neon·gold 앞면, red·forest·wave·check·moon·gold 뒷면)를 3D 카드 그림으로 그림(FK·BK 표). plain(f)·colors(f) 내보냄.
- 원카드·홀덤·블랙잭(onecard/game.js, tablekit/tgame.js): 상점이 G3CL 목록을 씀, g3_claim_items 도 부름(업적 보상 받기).
- 프리셀·스파이더 game.js 상점 부분 새로 씀: 앞면·뒷면은 equip_item('cface'/'cback'), 탁자는 g3_equip_set('cdtable'). 읽기는 oc_looks_of + g3_looks(cdtable 없으면 예전 fctable/sptable).
  원카드 쪽 앞면은 OCARD.plain 그림을 --cbg 바탕으로, 글자색은 OCARD.colors. 네 가지 색은 cardHTML 의 k0~k3 클래스 + body[data-four]. 뒷면은 OCARD.back 그림을 --bk 로.
- 서버: `_sql/cards/g3-19-card-share.sql` (equip_item·g3_equip_set 넓히기 + 예전 장착 옮겨 적기, md5 안전장치). **운영 적용됨(2026-12-17 11:27 UTC)**, 적용 뒤 md5 equip_item c481a439…, g3_equip_set 03c37e81…. zz 시험 계정으로 장착·거부를 확인하고 되돌림.

## 남은 일 / 확인 못 한 것
- 운영 SQL g3-19 적용 끝. 정식판 공개(12-17 21:20 KST): 루트 onecard·holdem·blackjack·freecell·spider·tablekit·g3kit/cardlook.js 에 같은 변경, ?v 1217-cdshare-live·1217-rl-cd-live, 루트 news.json 3줄, news7-live.
- 실제 브라우저 화면 확인 못 함(이 클라우드에 크롬 없음). 프리셀·스파이더에서 원카드 앞면(벚꽃·사이버·네 가지 색 등)이 글자와 잘 어울리는지, 390px 상점 줄을 PC Playwright 로 볼 것.
- 정식판 공개(12-17 21:20 KST, 사용자 "카드 꾸미기도 올려"): 루트 onecard·holdem·blackjack·freecell·spider·tablekit·g3kit/cardlook.js 에 같은 변경, ?v 1217-cdshare-live·1217-rl-cd-live, 루트 news.json 3줄, news7-live.
- 옛 2D 원카드(onecard/app.*.js, old.html)는 data.k 무늬를 모름 → 그 화면에선 기본 그림으로 보일 것(옮겨 적기는 비어 있을 때만이라 영향 적음).
