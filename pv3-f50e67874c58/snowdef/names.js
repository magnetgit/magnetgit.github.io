/* 눈고개 수비대 · 이름표. 게임에 보이는 유닛, 주인공, 보스 이름은 모두 여기서만 정함(한국어와 영어, 설명 줄까지).
   이름을 바꾸려면 이 파일의 한 줄만 고치고 ?v= 를 올리면 됨. 열쇠는 engine.js TK·MK, units.js UN, 주인공 동물 이름과 같고 고급은 "타워_갈래".
   저장과 기록은 열쇠로만 하므로 이름을 바꿔도 그대로임. 칭호는 붙이지 않음. */
(function(){
"use strict";
/* 열쇠:[이름, 영어 이름, 설명, 영어 설명] */
var N={
 /* 주인공 */
 fox:["라이엔","Ryen","북극여우 수비대장","Arctic Fox Captain"],
 bear:["우르센","Ursen","북극곰 수비대장","Polar Bear Captain"],
 rabbit:["루넬","Lunel","눈토끼 수비대장","Snow Rabbit Captain"],
 panda:["카르민","Carmin","레서판다 수비대장","Red Panda Captain"],
 leopard:["이르비스","Irbis","눈표범 수비대장","Snow Leopard Captain"],
 husky:["토르벤","Torben","허스키 수비대장","Husky Captain"],
 /* 일반 */
 peng:["아르벨","Arbel","펭귄 석궁수","Penguin Crossbow"],
 squ:["릭스","Rix","다람쥐 연발수","Squirrel Rapid-Fire"],
 beav:["캘버","Calver","비버 포수","Beaver Cannon"],
 deer:["세르빈","Cervin","순록 연금술사","Reindeer Alchemist"],
 racc:["템펠","Tempel","너구리 전령","Raccoon Herald"],
 wal:["가르딘","Gardin","바다코끼리 수문장","Walrus Gatekeeper"],
 ott:["루트라","Lutra","수달 작살꾼","Otter Harpooner"],
 alp:["코르디아","Cordia","알파카 기수","Alpaca Bannerman"],
 /* 고급 */
 peng_a:["아이젤","Izel","펭귄, 고드름 저격수","Penguin, Icicle Sniper"],
 peng_b:["듀엘","Duel","펭귄, 쌍발 연노수","Penguin, Twin Crossbows"],
 squ_a:["로타크","Rotak","다람쥐, 도토리 회전포","Squirrel, Acorn Gatling"],
 squ_b:["카스탄","Castan","다람쥐, 밤송이 사수","Squirrel, Chestnut Gunner"],
 beav_a:["아발란","Avalan","비버, 눈사태 박격포","Beaver, Avalanche Mortar"],
 beav_b:["베스퍼","Vesper","비버, 폭죽 대포","Beaver, Firework Cannon"],
 deer_a:["마그렌","Magren","순록, 용암 코코아","Reindeer, Lava Cocoa"],
 deer_b:["베이론","Vayron","순록, 증기 압력솥","Reindeer, Steam Cooker"],
 racc_a:["바소","Basso","너구리, 저음 우퍼","Raccoon, Bass Woofer"],
 racc_b:["비브라","Vibra","너구리, 메아리 스피커","Raccoon, Echo Speaker"],
 wal_a:["파비스","Pavis","바다코끼리, 얼음 방패 수문장","Walrus, Ice Shield Keeper"],
 wal_b:["볼란","Volan","바다코끼리, 슬랩샷 선수","Walrus, Slapshot Star"],
 ott_a:["레티아","Retia","수달, 그물 던지기","Otter, Net Thrower"],
 ott_b:["토르크","Torq","수달, 작살 릴","Otter, Harpoon Reel"],
 alp_a:["클라리온","Clarion","알파카, 털실 응원단","Alpaca, Yarn Cheer Squad"],
 alp_b:["헤이븐","Haven","알파카, 담요 보급대","Alpaca, Blanket Supply"],
 /* 특수 */
 tigA:["티렌","Tiren","백두산호랑이 의수 검객","Tiger Steelarm Blade"],
 /* 고대 */
 tigB:["티바르","Tivar","백두산호랑이 톱니 대검","Tiger Saw Greatsword"],
 /* 전설 */
 tigC:["티그로스","Tigros","백두산호랑이 팔칼 대장","Tiger Armblade Captain"],
 /* 신화 */
 tigD:["티그란","Tigran","기계 호랑이 대장군","Mecha Tiger General"],
 /* 특수 */
 badg:["라제크","Razek","오소리 쌍도끼 돌격병","Badger Twin Axes"],
 /* 전설 */
 bulg:["페르곤","Fergon","불가사리 쇠먹보","Bulgasari Iron Eater"],
 /* 특수 */
 eagl:["아퀼론","Aquilon","독수리 연발 석궁수","Eagle Repeater"],
 falA:["벨로","Velo","송골매 강습병","Falcon Raider"],
 /* 고대 */
 falB:["벨로카","Veloka","송골매 눈폭탄 편대","Falcon Snow Bombers"],
 /* 전설 */
 falC:["벨로체","Veloce","송골매 칼깃 대장","Falcon Bladewing"],
 /* 신화 */
 falD:["벨로스","Velos","기계 송골매 강습기","Mecha Falcon"],
 /* 특수 */
 fliz:["드란","Dran","날도마뱀 불씨 투척병","Glider Ember Thrower"],
 /* 고대 */
 drak:["칼란","Kalan","드레이크 불씨 지기","Drake Ember Keeper"],
 /* 전설 */
 wyvr:["칼디온","Kaldion","와이번 하늘 낚아채기","Wyvern Sky Snatcher"],
 /* 신화 */
 drgn:["칼드란","Kaldran","눈고개의 용","Snowpass Dragon"],
 /* 특수 */
 moos:["알케스","Alkes","말코손바닥사슴 코코아 포병","Moose Cocoa Gunner"],
 boaA:["에베른","Ebern","멧돼지 물수제비 포수","Boar Skip Gunner"],
 /* 전설 */
 boaB:["에베르크","Eberk","멧돼지 통나무 거포","Boar Log Cannon"],
 /* 고대 */
 hors:["플루비안","Pluvian","털말 화살비 궁수","Shaggy Horse Archer"],
 /* 전설 */
 esea:["살보른","Salvorn","코끼리물범 신기전 화차","Elephant Seal Rockets"],
 /* 신화 */
 mamm:["그란돌","Grandol","매머드 이동 포대","Mammoth Battery"],
 /* 특수 */
 porA:["히스탄","Histan","호저 가시 방패병","Porcupine Shield"],
 /* 전설 */
 porB:["히스트란","Hystran","호저 가시 요새","Porcupine Fortress"],
 /* 특수 */
 pang:["아르마딘","Armadin","천산갑 굴림 방벽","Pangolin Roller"],
 /* 고대 */
 musk:["무스카르","Muskar","사향소 철벽 대장","Musk Ox Iron Wall"],
 /* 전설 */
 rhin:["케라톤","Keraton","털코뿔소 되받는 성벽","Woolly Rhino Rampart"],
 /* 신화 */
 haet:["테미온","Themion","해태 산문 수호자","Haetae Gatekeeper"],
 /* 특수 */
 orcA:["오르칸","Orkan","범고래 닻 사슬꾼","Orca Anchor Chain"],
 lynx:["린시아","Lyncia","스라소니 그물 포수","Lynx Netter"],
 /* 고대 */
 turt:["포르투스","Portus","바다거북 네 닻 항구","Turtle Four Anchors"],
 /* 전설 */
 wolv:["투르빈","Turbin","울버린 하늘 사냥꾼","Wolverine Sky Hunter"],
 krak:["탈라사르","Thalassar","크라켄 여덟 팔","Kraken Eight Arms"],
 /* 신화 */
 hyun:["보레온","Boreon","떠다니는 요새 현무","Floating Fortress Tortoise"],
 /* 히든 */
 narw:["아스트렐","Astrel","일각고래 별바다","Narwhal Star Sea"],
 /* 특수 */
 crnA:["라테른","Latern","두루미 등불 길잡이","Crane Lantern Guide"],
 /* 전설 */
 crnB:["라테리온","Laterion","두루미 겨울 지휘자","Crane Winter Maestro"],
 /* 특수 */
 goos:["안세르","Anser","기러기 편대장","Goose Wing Leader"],
 /* 고대 */
 arch:["에오니스","Eonis","시조새 깃털 표식수","Archaeopteryx Marker"],
 /* 전설 */
 peac:["이리디안","Iridian","공작 천 개의 눈","Peacock Thousand Eyes"],
 /* 신화 */
 phnx:["레나시아","Renasia","불꽃 꼬리 봉황","Flame-tailed Phoenix"],
 /* 특수 */
 cmlA:["사하르","Sahar","쌍봉낙타 온기 배달부","Camel Warmth Courier"],
 belA:["벨룬","Bellun","흰고래 메아리 나팔수","Beluga Echo Horn"],
 /* 전설 */
 belB:["벨칸토","Belcanto","흰고래 산울림 오르간","Beluga Mountain Organ"],
 /* 고대 */
 slot:["도르멘","Dormen","땅늘보 담요 거인","Sloth Blanket Giant"],
 /* 전설 */
 monk:["테르만","Therman","눈원숭이 온천 지기","Snow Monkey Spa Keeper"],
 /* 신화 */
 toad:["미다르","Midar","금두꺼비 큰 종","Golden Toad Bell"],
 /* 히든 */
 samj:["솔베른","Solvern","삼족오 해 나르는 새","Samjogo Sunbearer"],
 mdrg:["세룰리온","Cerulion","용족 사이보그 용기사","Cyborg Dragon Knight"],
 smil:["스밀가르","Smilgar","외골격을 두른 검치호랑이","Exo-frame Sabre-tooth"],
 /* 보스 */
 bram:["브론토르","Brontor","돌뿔 대장","Captain Stonehorn"],
 bowl:["스트리고르","Strigor","서리 종 부엉이","Frost Bell Owl"],
 bgol:["글라드론","Gladron","걷는 요새","Walking Fortress"],
 bking:["보르그림","Borgrim","설인 왕","Yeti King"],
 /* 장군 */
 moth:["모르펠라","Morphella","자장가를 부르는 나방 장군","Lullaby Moth General"],
 weas:["벤타리스","Ventaris","방패연을 탄 눈족제비 장군","Kite-riding Snow Weasel General"],
 beet:["스카라곤","Scaragon","쟁기 뿔 딱정벌레 장군","Plough-horned Beetle General"],
 /* 마왕 */
 gloom:["녹타리스","Noctaris","긴 밤의 마왕","King of the Long Night"],
 /* 탈것 */
 loon:["에어론","Aeron","비버 열기구","Beaver Balloon"]
};
if(!SDU.KN)N.mdrg=N.mdrg.slice(0,2).concat("메카 드래곤","Mecha Dragon");   /* 새 몸이 오기 전까지는 지금 모습의 설명 */
var k,v,z,q,en={};
for(k in N){v=N[k];en[v[0]]=v[1];en[v[2]]=v[3];z=k.split("_");
  q=z[1]?SD.TK[z[0]][z[1]]:SD.TK[k]||SD.UN[k]||SD.MK[k];if(q){q.n=v[0];q.ds=v[2];}}
SD.MK.ghand.n=N.gloom[0]+"의 손";en[SD.MK.ghand.n]=N.gloom[1]+"'s Hand";
if(window.G3I18N&&G3I18N.add)G3I18N.add(en);
SD.NM=N;
/* 재료 자리에 쓰는 동물 이름: "펭귄 석궁수" 의 첫 낱말 */
SD.kin=function(k){return N[k]?N[k][2].split(/[ ,]/)[0]:SD.TK[k].n;};
})();
