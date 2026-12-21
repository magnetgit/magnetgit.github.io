/* 견습 마법사의 할로윈 밤 · 이야기(로비 줄거리, 고양이·맵 한 줄 소개, 판 중 대사 창). window.MSTORY
   대사 창: 정한 때(시작·유령 대장 두 번·우두머리 등장·우두머리 쓰러뜨림·이김·짐)에 해설 + 내 고양이 대사가 나옵니다.
   넘기기: 휴대폰은 화면 누르기, PC 는 클릭·스페이스·엔터. 혼자 하기는 대사 동안 판이 멈추고, 같이 하기는 멈추지 않고 몇 초 뒤 저절로 넘어갑니다.
   그림: ../assets/mage/vn/<고양이 번호>-<표정>.webp (노트북에서 만드는 2D 그림). 없으면 같은 고양이 n(보통) → 그래도 없으면 코드로 그린 얼굴.
   표정: n 보통 · h 기쁨 · s 놀람 · d 다짐 · c 울음 · a 화남 · b 부끄러움 · z 졸림 · m 으쓱 · f 겁먹음 · l 웃음 */
(function(){
"use strict";
var LOBBY="할로윈 밤, 고양이 마법학교의 졸업 시험 날. 누군가 학교의 '달빛 사탕 항아리'를 훔쳐 갔어요! 항아리가 없으면 새벽에 학교를 지키는 결계가 꺼져요. 사탕 자국은 호박밭에서 숲, 묘지, 학교 뒤뜰까지 이어져 있어요. 견습생들은 배운 마법을 섞어 가며 새벽까지 버티고 항아리를 되찾아야 해요. 그런데… 범인은 정말 밤의 대마녀일까요?";
/* 고양이 캐릭터: 성격 유형(품종 특징에서), 말버릇, 소품, 목표. 고르기 카드와 대사에 씀 */
var PERS=[
  {ty:"열혈 주인공",say:"포기? 그건 먹는 거냐옹!",acc:"이마 반창고 · 빨간 목도리",goal:"사탕 창고 당번의 책임을 지고, 언젠가 최고의 대마법사가 되는 것",
   one:"먹성 좋고 튼튼한 치즈 코숏. 넘어져도 바로 일어나는 열혈 바보."},
  {ty:"장난꾸러기 스피드광",say:"잡아 보시지~ 지롱!",acc:"나비넥타이 · 빗자루 고글",goal:"지각 대장 딱지를 떼고 학교 빗자루 최고 기록 세우기",
   one:"턱시도답게 늘 정장 차림, 속은 장난기 가득. 말도 발도 제일 빨라요."},
  {ty:"소심한 천재",say:"저, 저도… 할 수 있어요…!",acc:"커다란 동그란 안경 · 두꺼운 교과서",goal:"유령 공포증을 이기고 스스로를 믿는 것",
   one:"낯가림 심한 러시안블루. 겁은 많지만 얼음 마법은 학년 1등이에요."},
  {ty:"자칭 천재 라이벌",say:"후훗, 별이 그렇게 말했다!",acc:"별 모노클 · 별자리 망토",goal:"호떡을 이기고, 예언을 한 번이라도 맞히기",
   one:"말 많은 샴. 스스로 천재 예언가라 부르지만 예언은 늘 빗나가요. 몰래 밤새 연습하는 노력파."},
  {ty:"잠꾸러기 숨은 고수",say:"음냐… 자면서도 마법은 써져~",acc:"잎사귀 수면 안대 · 버섯 베개",goal:"끝까지 깨어서 친구들과 새벽 보기",
   one:"접힌 귀, 아저씨처럼 퍼질러 앉는 스코티시폴드. 졸린 눈 뒤에 숨은 실력이 있어요."},
  {ty:"다정한 거인",say:"괜찮아, 내 뒤로 와.",acc:"도토리 투구 · 나무 방패",goal:"울보를 졸업하고 친구들의 방패가 되는 것",
   one:"학교에서 제일 큰 메인쿤. 덩치와 달리 마음이 여려서 자주 울어요."},
  {ty:"도도한 아가씨 전략가",say:"우아하지 않으면 마법이 아니랍니다.",acc:"레이스 리본 모자 · 금빛 지팡이",goal:"완벽한 조합 마법 도감 완성하기",
   one:"느긋하고 우아한 페르시안. 털에 흙 묻는 건 질색이지만 마법 섞기는 천재예요."},
  {ty:"과묵한 외톨이",say:"…불운? 그건 너희 얘기다.",acc:"한쪽 눈 가린 앞머리 · 낡은 은방울",goal:"어릴 적 자기를 구해 준 마녀에게 은혜 갚기",
   one:"검은 고양이라 불운하다는 오해를 받는 아이. 말은 없지만 누구보다 다정해요."}
];
var CAT1=PERS.map(function(p){return p.one;});
/* 맵 한 줄 */
var MAP1=[
  "사탕 자국이 시작되는 곳. 사탕을 주워 먹은 호박들이 깨어났어요.",
  "보라 안개 속 버섯과 물약 솥. 대마녀의 제자가 길을 지켜요.",
  "묘비가 덜덜 떠는 밤. 잠 못 든 묘지기가 뭔가를 알고 있대요.",
  "땅 밑에서 그림자가 새어 나오는 곳. 모든 이야기가 여기서 끝나요."
];
var WHO={N:{n:"",ic:""},S:{n:"이야기 쪽지",ic:"📜"},z1:{n:"호박 대왕",ic:"🎃"},z2:{n:"심술 마녀",ic:"🧹"},z3:{n:"묘지기 유령",ic:"👻"},z4:{n:"밤의 대마녀",ic:"🌙"},P:{n:"교장 선생님",ic:"🦉"}};
/* 고양이 대사: 때마다 [말, 표정] */
var CL=[
 {start:["사탕 창고 당번은 나였어! 내가 꼭 되찾는다냐옹!","d"],e1:["덩치만 크면 다냐! 반창고 하나 더 붙이면 그만이야!","a"],e2:["배고파질수록 힘이 난다냐옹!","l"],bossin:["포기? 그건 먹는 거냐옹! 간다아!","d"],boss:["이겼다! …이따 사탕 하나만 먹어도 되지?","h"],win:["봤냐! 이게 대마법사의 첫걸음이다냐옹!","l"],lose:["으아앙… 아직 안 끝났어… 다음엔 꼭…!","c"]},
 {start:["오늘은 지각 안 했지롱! 내가 1등!","m"],e1:["대장님~ 잡아 보시지~ 지롱!","m"],e2:["헉헉, 말하면서 뛰는 거 은근 힘드네!","s"],bossin:["잠깐, 저건 반칙 아니야?!","f"],boss:["봤지? 빠른 게 최고라니까 지롱!","l"],win:["새벽 종, 오늘은 내가 제일 먼저 들었어!","h"],lose:["이번엔… 넘어지는 것도 1등이네…","c"]},
 {start:["교, 교과서 312쪽대로만 하면… 돼요…","f"],e1:["유, 유령은 아니죠? 아니라고 해 줘요…","f"],e2:["무섭지 않아요. 꼬리가 떨리는 건… 추워서예요.","b"],bossin:["저, 저도… 할 수 있어요…!","d"],boss:["…했어요. 제가… 해냈어요!","h"],win:["밤새 한 번도 안 울었어요. …아마도요.","b"],lose:["죄송해요… 312쪽 다시 읽고 올게요…","c"]},
 {start:["후훗, 별이 말했다! 진짜 범인은 땅 밑에 있다!","m"],e1:["이것도 예언했다. 방금 막.","m"],e2:["별자리가… 어라? 구름이 가렸잖아!","s"],bossin:["이, 이건 예언에 없었는데?!","f"],boss:["거 봐라! 천재의 승리다! 호떡, 봤냐!","l"],win:["예언 적중! …이번엔 진짜다!","h"],lose:["별이 오늘은… 좀 졸렸나 보군…","c"]},
 {start:["음냐… 새벽까지면… 낮잠 세 번 참아야 하네…","z"],e1:["어라, 깼어 깼어. 자면서도 마법은 써져~","m"],e2:["졸릴 땐 사탕… 사탕은 최고야…","z"],bossin:["…이건 꿈이 아니구나. 그럼 진심으로 간다.","d"],boss:["후아암… 이제 진짜 자도 되는 거지…?","h"],win:["새벽이야… 이제… 쿨…","z"],lose:["음냐… 5분만 더…","z"]},
 {start:["괜찮아, 다들 내 뒤로 와. 내가 앞장설게.","d"],e1:["크고 무서워… 하지만 내가 더 커!","c"],e2:["울면서도 마법은 쓸 수 있어!","c"],bossin:["친구들은… 내가 지킬 거야!","d"],boss:["흐아앙, 이겼어… 이건 기뻐서 우는 거야…","c"],win:["다들 무사해서… 정말 다행이야…","h"],lose:["미안해… 더 튼튼했어야 했는데…","c"]},
 {start:["흥, 털에 흙만 안 묻으면 된답니다.","m"],e1:["어머, 무례하게 다가오시네요?","a"],e2:["불과 얼음을 섞으면… 후훗, 도감에 적어 둬야겠어요.","m"],bossin:["우아하지 않으면 마법이 아니랍니다. 보여 드리죠.","d"],boss:["털이 엉망이네요. …뭐, 나쁘진 않았답니다.","b"],win:["흙투성이 새벽이라니. …그래도 예쁘네요.","h"],lose:["다음엔… 빗질부터 하고 오겠어요…","c"]},
 {start:["…대마녀가 정말 도둑일까.","n"],e1:["저 녀석들, 화났다기보다… 아파 보여.","n"],e2:["저주가 땅에서 새어 나오고 있어.","s"],bossin:["…싸우고 나면 얘기할 수 있겠지.","d"],boss:["괜찮아. 넌 나쁜 애가 아니었어.","n"],win:["…다 같이라서, 나쁘지 않았어.","b"],lose:["…불운? 그건 너희 얘기다. 아홉 목숨 중 하나일 뿐.","d"]}
];
/* 맵·고양이별로 바꾸는 대사 "맵:때" */
var CX={
  0:{"0:start":["창고 지키다 깜빡 졸았는데… 내 탓이야! 꼭 되찾는다냐옹!","d"],"3:win":["대마법사는 아직이지만… 오늘은 최고의 당번이었다냐옹!","l"]},
  1:{"3:win":["지각 안 한 첫날이 졸업식이라니, 완벽하지롱!","l"]},
  2:{"2:start":["여… 여기 묘지잖아요. 괜찮아요. 괜찮…지 않아요!","f"],"2:boss":["유령도 잠들면… 귀엽네요. 이제 안 무서워요!","h"]},
  3:{"3:boss":["땅 밑…?! 내 예언이 맞았잖아!","s"],"3:win":["봤지? 진짜 범인은 땅 밑에 있다고 했잖아! 천재다!","l"]},
  4:{"3:win":["…끝까지 안 잤어! 이제… 자도… 쿨.","z"]},
  5:{"3:bossin":["무서워도… 이번엔 안 도망갈 거야! 내 뒤로 와!","d"],"3:win":["이번엔… 안 울었어. 조금밖에.","h"]},
  6:{"1:start":["버섯 독은 좋은 재료랍니다. 도감에 적어 두죠.","m"],"3:win":["흙투성이도 괜찮네요. 다 같이 묻었으니까요.","l"]},
  7:{"0:start":["…이 은방울, 어릴 때 마녀가 준 거야. 그 마녀가 도둑일 리 없어.","n"],"1:boss":["봐. 제자가 저렇게 우는데, 나쁜 스승일 리 없어.","n"],"3:boss":["…역시. 그때 날 구해 준 게 당신이었구나.","c"],"3:win":["…은혜는 갚았어. 이제 파티 가자.","h"]}
};
/* 맵 장면: [말하는 이, 말] · "@" 는 내 고양이 대사 자리 */
var SC=[
 {start:[["N","할로윈 밤, 졸업 시험 날. 학교의 달빛 사탕 항아리가 사라졌어요!"],["N","항아리가 없으면 새벽에 학교 결계가 꺼져요. 사탕 자국은 호박밭으로 이어져요."],["@"]],
  e1:[["N","사탕 냄새를 맡은 유령 대장이 다가와요!"],["@"]],
  e2:[["N","반쯤 먹다 만 사탕 포장지가 굴러다녀요. 범인은 이 근처에 있어요."],["@"]],
  bossin:[["z1","꺼억! 이 맛있는 사탕은 내 거다, 호박!"],["@"]],
  boss:[["z1","배… 배탈 났다, 호박… 나머지 사탕은 숲으로 날아갔다, 호박…"],["@"]],
  win:[["N","새벽까지 버텼어요! 사탕 자국은 마녀의 숲으로 이어져요."],["@"]],
  lose:[["N","견습생들이 쓰러졌어요. 호박들이 사탕 파티를 벌이고 있어요…"],["@"]]},
 {start:[["N","보라 안개 낀 마녀의 숲. 나뭇가지마다 사탕이 걸려 있어요."],["N","누군가 일부러 길을 표시해 둔 것 같기도 해요."],["@"]],
  e1:[["N","버섯 사이로 유령 대장이 나타났어요!"],["@"]],
  e2:[["z2","(멀리서) 스승님 심부름 중이니까 방해하지 마!"],["@"]],
  bossin:[["z2","숙제 대신 사탕 지키는 것도 힘들다고! 덤벼!"],["@"]],
  boss:[["z2","흐앙… 스승님은 도둑이 아니야! 묘지에서 의식을 준비하고 계신다고!"],["@"]],
  win:[["N","의식? 대마녀는 왜 사탕이 필요했을까요? 자국은 달빛 묘지로 이어져요."],["@"]],
  lose:[["z2","거 봐! 스승님 일은 방해하면 안 된다니까!"],["@"]]},
 {start:[["N","푸른 안개가 흐르는 달빛 묘지. 묘비들이 덜덜 떨고 있어요."],["@"]],
  e1:[["N","잠 못 든 유령 대장이 잔뜩 화가 났어요."],["@"]],
  e2:[["N","땅이 낮게 우르릉 울려요. 저주는 땅속에서 올라오는 것 같아요."],["@"]],
  bossin:[["z3","누가 내 잠을 깨웠느냐아… 백 년 만에 겨우 잠들었는데에…"],["@"]],
  boss:[["z3","하암… 그 마녀 말이냐? 백 년 전엔 이 학교 선생님이었지…"],["z3","학교 뒤뜰 아래를 지키던 착한 선생님… 쿨…"],["@"]],
  win:[["N","대마녀가 학교 선생님이었다고? 마지막 자국은 학교 뒤뜰로 향해요."],["@"]],
  lose:[["z3","조용히 좀 하자아… 쿨…"],["@"]]},
 {start:[["N","촛불이 떠다니는 무너진 학교 뒤뜰. 땅 밑에서 검은 그림자가 새어 나와요."],["@"]],
  e1:[["N","그림자를 먹고 커진 유령 대장이에요!"],["@"]],
  e2:[["N","뒤뜰 한가운데 달빛 사탕 항아리가 빛나요. 그 옆엔 커다란 마법진이…"],["@"]],
  bossin:[["z4","왔구나, 꼬마 견습생들. 이 봉인을 지킬 만큼 강한지 보자!"],["@"]],
  boss:[["z4","…훌륭하구나. 이제 진실을 말해 주마."],["z4","이 땅 밑엔 그림자 호박왕이 잠들어 있단다. 봉인이 풀려서 달빛 사탕으로 다시 채우려 했지."],["z4","너희가 본 저주와 몹은 새어 나온 봉인의 힘이었어."],["@"],["N","견습생들은 배운 조합 마법을 모아 대마녀와 함께 봉인을 채워요!"]],
  win:[["N","땡, 땡… 새벽 종이 울려요. 봉인이 다시 단단해졌어요!"],["P","다들 잘했어요. 시험지 맨 아래 작은 글씨는 읽어 봤나요?"],["P","'밤의 대마녀를 도울 것.' 저 마녀는 내 옛 짝꿍이랍니다."],["z4","…백 년 만에 파티에 초대받았네. 고마워, 꼬마들."],["@"],["N","모두 졸업! 해피 할로윈!"]],
  lose:[["z4","아직 부족하구나. 봉인이 버티는 동안… 다시 오렴."],["@"]]}
];
/* 이야기 쪽지 8장(맵마다 2장): 건물 안에서 찾음. 줄거리의 단서 */
var LORE=[
 {n:"창고 당번 일지",t:"밤 10시, 창고 앞에서 깜빡 졸았다. 눈을 떠 보니 항아리가 없었다. 바닥엔 사탕 자국과… 이상하게 정중한 발자국."},
 {n:"사탕 포장지 메모",t:"'달빛 사탕은 봉인용. 절대 먹지 말 것.' 누군가 급하게 쓴 글씨다. 호박 대왕은 이걸 못 읽은 모양이다."},
 {n:"심술 마녀의 숙제장",t:"스승님 숙제: 사탕 자국을 일부러 남겨서 견습생들을 뒤뜰까지 데려올 것. …왜 그래야 하지?"},
 {n:"물약 솥 밑의 쪽지",t:"그림자 호박왕은 백 년마다 깨어난다. 달빛 사탕으로 봉인을 다시 채울 것. 혼자서는 힘들다."},
 {n:"오래된 졸업 사진",t:"백 년 전 졸업 사진. 맨 앞줄에 나란히 웃고 있는 두 마녀. 한 명은 지금의 교장 선생님을 꼭 닮았다."},
 {n:"묘지기의 비석",t:"'뒤뜰의 문지기, 여기 잠들다. …아니, 자고 있다. 깨우지 마시오.'"},
 {n:"교장 선생님의 편지",t:"'친구에게. 올해도 봉인이 약해지고 있어. 아이들을 보낼게. 이번엔 너 혼자 지지 마.'"},
 {n:"봉인 마법진 설계도",t:"다섯 속성을 모두 담은 마법이면 봉인을 오래 채울 수 있다. 그 이름은… '할로윈의 새벽'."}
];
/* ── 적 공격 첫 경고: 그런 공격을 하는 몹이 처음 보일 때 한 번만(기기마다 기억). 동료 고양이(서리, 내가 서리면 그믐)가 알려 줌 ── */
var WARN={
  x:["해골 궁수는 멀리서 뼈 화살을 쏴요. 발밑에 빨간 고리가 달린 건 모두 적의 공격이에요. 옆으로 비켜요!","f"],
  h:["꼬마 마녀는 저주 구슬을 세 갈래 부채꼴로 던져요. 빨간 고리 구슬 사이 틈으로 빠져나가면 돼요.","n"],
  s:["거미가 쏘는 실뭉치에 맞으면 발이 느려져요. 빨간 고리가 보이면 피해요!","f"],
  p:["호박 폭탄병이 던진 폭탄은 떨어질 곳에 빨간 원이 생겨요. 안쪽이 다 차오르면 터지니까 원 밖으로 나가요!","s"],
  w:["빗자루가 멈칫하면 바닥에 빨간 길이 깔려요. 곧 그 길로 돌진하니까 길 옆으로 비켜서요.","n"],
  z1:["호박 대왕이 멈칫하면 빨간 길이 생기고 그대로 굴러 와요! 길 옆으로 피해요!","s"],
  z2:["심술 마녀는 사방으로 저주 구슬을 뿌려요. 빨간 고리 구슬 사이 틈을 찾아 빠져나가요.","n"],
  z4:["대마녀도 사방으로 저주 구슬을 뿌려요. 빨간 고리 구슬 사이 틈을 찾아요!","d"]
};
function warnLines(k,mine,first){var w=WARN[k];if(!w)return [];var who=mine===2?"c7":"c2",t=w[0];
  if(who==="c2")t=t.replace(/^(.)/,"$1, $1").replace(/^(.), \1(.)/,"$1, $1$2");   /* 서리는 살짝 더듬어요 */
  if(who==="c7")t=t.replace(/이에요/g,"이야").replace(/예요/g,"야").replace(/요([.!])/g,"$1");   /* 그믐은 반말 */
  var L=[];if(first)L.push({who:who,t:who==="c2"?"교, 교과서 312쪽에 나와요… 빨간색으로 표시된 건 전부 적의 공격이래요!":"빨간색은 적의 공격이야. 기억해 둬.",e:who==="c2"?"f":"n"});
  L.push({who:who,t:t,e:w[1]});return L;}
function loreLines(pg){var o=LORE[pg];return o?[{who:"S",t:"📜 "+o.n,e:"n"},{who:"S",t:o.t,e:"n"}]:[];}
function loreHTML(got){return '<div class="lore">'+LORE.map(function(o,i){var k=got.indexOf(i)>=0;return '<div class="lr'+(k?"":" q")+'"><b>'+(k?o.n:"???")+'</b><small>'+(k?o.t:(["호박밭","마녀의 숲","달빛 묘지","학교 뒤뜰"][i>>1])+"의 건물 어딘가에")+'</small></div>';}).join("")+'</div>';}
function catLine(hk,map,beat){var o=CX[hk]&&CX[hk][map+":"+beat];return o||(CL[hk]||CL[0])[beat]||["…","n"];}
function lines(map,beat,hk){
  var s=(SC[map]||SC[0])[beat];if(!s)return [];
  return s.map(function(x){if(x[0]==="@"){var c=catLine(hk,map,beat);return {who:"@",t:c[0],e:c[1]};}return {who:x[0],t:x[1],e:"n"};});
}

/* ── 코드로 그린 얼굴(2D 그림이 오기 전 자리 채움) ── */
function face(look,e,size){
  look=look||{};var f=look.fur||"#f2a65a",bl=look.belly||look.paws||"#fff3e0",ey=look.eye||"#e8a02a",pt=look.point,str=look.str;
  var W=size||120,eye,mouth,extra="";
  switch(e){
    case "h":case "l":eye='<path d="M38 60q7-8 14 0M68 60q7-8 14 0" stroke="#2a1d1d" stroke-width="4" fill="none" stroke-linecap="round"/>';mouth=e==="l"?'<path d="M50 74q10 12 20 0z" fill="#7a2b36"/>':'<path d="M52 74q8 7 16 0" stroke="#2a1d1d" stroke-width="3" fill="none" stroke-linecap="round"/>';break;
    case "c":eye='<path d="M38 58q7 5 14 0M68 58q7 5 14 0" stroke="#2a1d1d" stroke-width="4" fill="none" stroke-linecap="round"/>';extra='<path d="M42 64q-3 10 0 16M78 64q3 10 0 16" stroke="#7cc7ff" stroke-width="5" fill="none" stroke-linecap="round"/>';mouth='<path d="M52 80q8-7 16 0" stroke="#2a1d1d" stroke-width="3" fill="none" stroke-linecap="round"/>';break;
    case "z":eye='<path d="M38 62h14M68 62h14" stroke="#2a1d1d" stroke-width="4" stroke-linecap="round"/>';extra='<text x="88" y="36" font-size="16" fill="#cfd8ff" font-family="sans-serif">z</text>';mouth='<ellipse cx="60" cy="76" rx="4" ry="3" fill="#7a2b36"/>';break;
    case "s":case "f":eye='<circle cx="45" cy="60" r="8" fill="#fff"/><circle cx="75" cy="60" r="8" fill="#fff"/><circle cx="45" cy="60" r="4" fill="#2a1d1d"/><circle cx="75" cy="60" r="4" fill="#2a1d1d"/>';mouth='<ellipse cx="60" cy="77" rx="5" ry="6" fill="#7a2b36"/>';if(e==="f")extra='<path d="M88 46q4 6 0 10" stroke="#9fd0ff" stroke-width="3" fill="none"/>';break;
    case "a":eye='<path d="M37 54l15 6M83 54l-15 6" stroke="#2a1d1d" stroke-width="4" stroke-linecap="round"/><circle cx="45" cy="63" r="4" fill="#2a1d1d"/><circle cx="75" cy="63" r="4" fill="#2a1d1d"/>';mouth='<path d="M52 78q8-6 16 0" stroke="#2a1d1d" stroke-width="3" fill="none" stroke-linecap="round"/>';break;
    case "m":eye='<path d="M38 61h14M68 61h14" stroke="#2a1d1d" stroke-width="4" stroke-linecap="round"/><circle cx="45" cy="64" r="3" fill="'+ey+'"/><circle cx="75" cy="64" r="3" fill="'+ey+'"/>';mouth='<path d="M52 75q10 6 18-3" stroke="#2a1d1d" stroke-width="3" fill="none" stroke-linecap="round"/>';break;
    default:eye='<ellipse cx="45" cy="61" rx="6" ry="7.5" fill="'+ey+'"/><ellipse cx="75" cy="61" rx="6" ry="7.5" fill="'+ey+'"/><ellipse cx="45" cy="62" rx="2.4" ry="5" fill="#1b1414"/><ellipse cx="75" cy="62" rx="2.4" ry="5" fill="#1b1414"/>';mouth='<path d="M54 74q3 4 6 0q3 4 6 0" stroke="#2a1d1d" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  }
  if(e==="b"){eye=eye||"";extra+='<ellipse cx="38" cy="72" rx="7" ry="4" fill="#ff8fa3" opacity=".7"/><ellipse cx="82" cy="72" rx="7" ry="4" fill="#ff8fa3" opacity=".7"/>';}
  /* 새 모양(3D·대사 그림과 같게): 넓은 챙 모자를 눌러 쓰고, 귀는 모자 구멍으로 나옴. 모자 띠 + 금 버클 */
  var ec=pt||f,ears=look.fold?'<path d="M27 40q0-12 15-12q-4 9-15 12zM93 40q0-12-15-12q4 9 15 12z" fill="'+ec+'"/>':
    '<path d="M25 40l5-25l18 15zM95 40l-5-25l-18 15z" fill="'+ec+'"/><path d="M30 36l2-13l9 8zM90 36l-2-13l-9 8z" fill="#ffb3c0"/>'+
    (look.tuft?'<path d="M30 15l-3-7l5 4zM90 15l3-7l-5 4z" fill="'+ec+'"/>':"")+'<ellipse cx="34" cy="40" rx="8" ry="2.4" fill="#1e1438"/><ellipse cx="86" cy="40" rx="8" ry="2.4" fill="#1e1438"/>';
  var stripes=str?'<path d="M44 46q16 5 32 0M48 52q12 4 24 0" stroke="'+str+'" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".8"/>':"";
  var mask=pt?'<ellipse cx="60" cy="70" rx="20" ry="15" fill="'+pt+'" opacity=".55"/>':"";
  var blaze=look.blaze?'<path d="M56 48q4-3 8 0l4 20h-16z" fill="'+bl+'"/>':"";
  var muzzle='<ellipse cx="60" cy="74" rx="14" ry="10" fill="'+bl+'"/><path d="M57 70h6l-3 3.4z" fill="#e88a9a"/>';
  var hat='<path d="M40 38q2-30 26-34q8-1 10 6q-12 2-12 28z" fill="#4a3285"/><path d="M70 6q10 0 14 8q-6-4-12-2z" fill="#4a3285"/>'+
    '<path d="M38 33q22-5 44 0v7q-22-4-44 0z" fill="#2a1d4d"/><rect x="55" y="31.5" width="10" height="9" rx="1.6" fill="none" stroke="#f2c14e" stroke-width="2.2"/>'+
    '<ellipse cx="60" cy="40" rx="54" ry="9" fill="#3a2766"/><path d="M8 40q52 12 104 0" stroke="#2a1d4d" stroke-width="2" fill="none"/>';
  var mono=look.mono?'<circle cx="75" cy="61" r="9.5" fill="none" stroke="#f2c14e" stroke-width="2.4"/><path d="M83 66q4 10 0 18" stroke="#f2c14e" stroke-width="1.4" fill="none"/>':"";
  var body=look.long?'<ellipse cx="60" cy="64" rx="40" ry="33" fill="'+f+'"/>':'<ellipse cx="60" cy="64" rx="36" ry="30" fill="'+f+'"/>';
  return '<svg viewBox="0 0 120 112" width="'+W+'" height="'+Math.round(W*112/120)+'" aria-hidden="true">'+body+stripes+mask+blaze+muzzle+eye+mono+mouth+hat+ears+extra+'</svg>';
}

/* ── 대사 창 ── */
var box=null,cur=null;
function el(){
  if(box)return box;
  box=document.createElement("div");box.id="vn";box.hidden=true;
  box.innerHTML='<div class="vnPic"></div><div class="vnBox"><b class="vnWho"></b><p class="vnTxt"></p><div class="vnFoot"><span class="vnHint"></span><button class="vnSkip" type="button">건너뛰기</button></div></div>';
  document.body.appendChild(box);
  box.addEventListener("click",function(e){if(e.target.closest(".vnSkip")){end();return;}next();});
  window.addEventListener("keydown",function(e){if(!cur||box.hidden)return;if(/INPUT|TEXTAREA/.test((e.target||{}).tagName||""))return;
    if(e.code==="Space"||e.code==="Enter"||e.code==="NumpadEnter"){e.preventDefault();next();}else if(e.code==="Escape"){end();}},true);
  return box;
}
var VNV="?v=1221-mge";
function picFor(hk,e,look){
  var base="../assets/mage/vn/"+hk+"-",d=document.createElement("div");d.className="vnFace";d.innerHTML=face(look,e,200);
  if(window.MSTORY.noImg)return d;
  var im=new Image();im.alt="";im.className="vnImg";im.onload=function(){d.innerHTML="";d.appendChild(im);};
  im.onerror=function(){if(e!=="n"&&!im._n){im._n=1;im.src=base+"n.webp"+VNV;}};
  im.src=base+e+".webp"+VNV;return d;
}
function paint(){
  var L=cur.L[cur.i];if(!L){end();return;}
  var b=el(),pic=b.querySelector(".vnPic"),w=WHO[L.who];
  b.classList.toggle("nar",L.who==="N");b.classList.toggle("other",L.who!=="@"&&L.who!=="N");
  pic.innerHTML="";
  var oc=/^c(\d)$/.exec(L.who),OC=oc&&window.SV&&SV.CATS[+oc[1]];
  if(L.who==="@")pic.appendChild(picFor(cur.hk,L.e,cur.look));
  else if(OC)pic.appendChild(picFor(+oc[1],L.e||"n",OC.look));      /* 다른 고양이(동료)가 알려 줄 때 */
  else if(w&&w.ic){pic.innerHTML='<div class="vnIc">'+w.ic+'</div>';
    if(/^z\d$/.test(L.who)&&!window.MSTORY.noImg){var im=new Image();im.alt="";im.className="vnImg vnBoss";im.onload=function(){if(pic.firstChild&&pic.firstChild.className==="vnIc"){pic.innerHTML="";pic.appendChild(im);}};im.src="../assets/mage/vn/"+L.who+"-n.webp"+VNV;}}
  b.querySelector(".vnWho").textContent=L.who==="@"?cur.name:OC?OC.n:(w?w.n:"");
  b.querySelector(".vnTxt").textContent=L.t;
  if(window.MSND&&MSND.voice)try{MSND.voice(L.who==="@"?cur.hk:OC?+oc[1]:L.who,L.e||"n",L.t);}catch(e){}
  b.querySelector(".vnHint").textContent=(cur.i+1)+"/"+cur.L.length+" · "+(cur.auto?"잠시 뒤 넘어가요 · 눌러서 넘기기":matchMedia("(pointer:fine)").matches?"클릭·스페이스로 넘기기":"눌러서 넘기기");
  clearTimeout(cur.tm);if(cur.auto)cur.tm=setTimeout(next,Math.max(2600,L.t.length*90));
}
function next(){if(!cur)return;cur.i++;if(cur.i>=cur.L.length)end();else paint();}
function end(){if(!cur)return;var c=cur;cur=null;if(window.MSND&&MSND.hush)MSND.hush();clearTimeout(c.tm);box.hidden=true;document.body.classList.remove("vnOn");if(c.done)c.done();}
/* o: {map, beat, hk, name, look, auto(같이 하기), done} */
function play(o){
  var L=o.lines||lines(o.map,o.beat,o.hk);if(!L.length){if(o.done)o.done();return false;}
  if(cur)end();
  cur={L:L,i:0,hk:o.hk,name:o.name,look:o.look,auto:!!o.auto,done:o.done};
  el().hidden=false;el().classList.toggle("auto",cur.auto);document.body.classList.add("vnOn");paint();return true;
}
window.MSTORY={WARN:WARN,warnLines:warnLines,LORE:LORE,loreLines:loreLines,loreHTML:loreHTML,CAT1:CAT1,PERS:PERS,MAP1:MAP1,lines:lines,face:face,play:play,end:end,open:function(){return !!cur;},noImg:/[?&]noassets/.test(location.search)};
})();
