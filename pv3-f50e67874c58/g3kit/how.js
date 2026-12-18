/* 새 3D 게임들이 함께 쓰는 "HOW TO PLAY" 버튼과 게임 방법 창.
   쓰는 법: <script src="../g3kit/how.js"></script> 뒤에 G3HOW.init({game:"darts"})
   - 첫 화면(#home), 대기실(#room), 게임 중 위쪽 줄(#hud .bar)에 "? HOW TO PLAY" 버튼을 붙입니다.
     게임 중 줄에 이미 #bHow 가 있으면(요트·원카드) 그 버튼을 이 창으로 바꿉니다.
   - 터치 기기(휴대폰·태블릿)면 모바일 조작을, 마우스가 있는 컴퓨터면 PC 조작을 저절로 보여 줍니다.
   - 처음 들어온 사람에게는 첫 화면에서 한 번 저절로 열립니다.
   - 장마다 실제 게임 화면 그림(어둡게 + 누를 곳만 밝게 + 화살표 + 글씨)을 넘겨 봅니다. 그림은 assets/<게임>/how/m-N.webp(모바일), pc-N.webp(PC).
     그림은 손으로 그리지 않고 Playwright 로 실제 게임을 띄워 찍습니다. 마지막 장은 규칙.
   번쩍이는 효과는 없습니다. */
(function(){
"use strict";
var D={
darts:{title:"다트",v:"1209",goal:"모두가 각자 자기 과녁에 <b>동시에</b> 던져요. 한 차례에 다트 3발.",
  pages:[
   {h:"① 겨누기",m:"과녁을 <b>손가락으로 누른 채</b> 움직여 겨눠요. 오래 누르고 있을수록 조준 원이 덜 흔들려요.",pc:"과녁 위에서 <b>마우스 왼쪽 버튼을 누른 채</b> 움직여 겨눠요. 오래 누르고 있을수록 덜 흔들려요."},
   {h:"② 힘 게이지에 맞춰 던지기",m:"손을 떼면 그 자리에 고정되고 아래에 게이지가 나와요. 바늘이 <b>가운데(초록)</b>에 왔을 때 <b>한 번 더 톡</b> 누르면 날아가요.",pc:"버튼을 떼면 그 자리에 고정되고 아래에 게이지가 나와요. 바늘이 <b>가운데(초록)</b>에 왔을 때 <b>한 번 더 클릭</b>하면 날아가요."},
   {h:"③ 점수와 남은 시간",t:"위쪽에 각자의 점수와 몇 번째 차례인지, 아래에 이번 차례 다트 3발의 점수가 보여요. 노란 줄은 남은 시간(30초)이고, <b>점수표</b>는 모두의 점수를 보여 줘요."}],
  rules:["<b>카운트업</b>: 8번의 차례(24발) 동안 점수를 더해 가장 높은 사람이 이겨요.",
    "<b>301 · 501</b>: 그 점수에서 맞힌 만큼 빼서 <b>정확히 0</b>을 만들어요. 남은 점수보다 많이 맞히면 그 차례는 무효예요.",
    "바깥 좁은 링은 <b>2배</b>, 안쪽 좁은 링은 <b>3배</b>, 한가운데 작은 원은 50점, 그 바로 바깥 원은 25점이에요.",
    "차례마다 30초가 있어요."]},
bowling:{title:"볼링",v:"1209",goal:"모두가 각자 자기 레인에서 <b>동시에</b> 쳐요. 10프레임 점수가 가장 높으면 이겨요.",
  pages:[
   {h:"① 서는 자리 잡기",m:"공을 <b>옆으로 끌면</b> 서는 자리가 바뀌어요.",pc:"공을 <b>마우스로 누른 채 옆으로 끌면</b> 서는 자리가 바뀌어요."},
   {h:"② 굴리기 · 커브공",m:"화면을 <b>위로 휙 튕기면</b> 굴러가요. 빨리 튕길수록 빠르고, 비스듬히 튕기면 그 방향으로 가요. <b>커브공</b>: 활처럼 <b>휘게 끌면서</b> 튕기면, 불룩한 쪽으로 나갔다가 반대로 휘어 들어와요. 앞으로 <b>길게</b> 끌수록 더 휘어요.",pc:"마우스를 누른 채 <b>위로 휙 올리고 떼면</b> 굴러가요. 빨리 올릴수록 빠르고, 비스듬히 올리면 그 방향으로 가요. <b>커브공</b>: 활처럼 <b>휘게 움직이면서</b> 던지면, 불룩한 쪽으로 나갔다가 반대로 휘어 들어와요. 길게 움직일수록 더 휘어요."},
   {h:"③ 공 고르기 · 점수판",t:"왼쪽 아래 단추로 대기실에서 고른 <b>공 2개</b> 중 던질 공을 바꿔요. 위쪽은 <b>10프레임 점수판</b>, 왼쪽은 <b>남은 핀</b>, 아래 노란 줄은 남은 시간(40초)이에요."}],
  rules:["한 프레임에 2번 굴려요. 한 번에 다 쓰러뜨리면 <b>스트라이크</b>(다음 두 번 점수를 더 받아요), 두 번에 다 쓰러뜨리면 <b>스페어</b>(다음 한 번을 더 받아요).",
    "10프레임에서 스트라이크·스페어를 하면 한 번 더 굴려요.",
    "무거운 공은 핀을 세게 치지만 느리고 덜 휘어요. 가벼운 공은 빠르고 많이 휘어요.",
    "<b>팀전</b>은 팀마다 레인 하나, 팀원이 프레임마다 번갈아 쳐요. 차례마다 40초가 있어요."]},
pool:{title:"포켓볼",v:"1209",goal:"차례대로 흰 공을 쳐서 공을 구멍에 넣어요. <b>8볼</b>과 <b>9볼</b>이 있어요.",
  pages:[
   {h:"① 겨누기",m:"당구대를 <b>손가락으로 끌면</b> 큐가 돌아가고, 겨눌 곳을 <b>톡</b> 누르면 그쪽을 겨눠요.",pc:"당구대를 <b>마우스로 끌면</b> 큐가 돌아가고, 겨눌 곳을 <b>클릭</b>하면 그쪽을 겨눠요. 키보드 <b>← →</b>로 조금씩, <b>Shift</b>를 같이 누르면 아주 조금씩 돌아요."},
   {h:"② 당겨서 치기",m:"오른쪽 <b>당겨서 치기</b> 막대를 <b>아래로 끌었다 놓으면</b> 쳐요. 많이 당길수록 세게 쳐요. 끝까지 위로 되돌려 놓으면 치지 않아요.",pc:"오른쪽 <b>당겨서 치기</b> 막대를 <b>마우스로 아래로 끌었다 놓으면</b> 쳐요. 많이 당길수록 세게 쳐요. 끝까지 위로 되돌려 놓으면 치지 않아요."},
   {h:"③ 아래 단추 · 당점",m:"<b>큐 시점 / 위에서</b>로 보는 방향을, <b>◀ ▶</b>로 조금씩 돌리기를 해요. 가운데 동그란 단추나 <b>흰 공을 톡</b> 누르면 <b>당점 시점</b>이 되어, 공을 눌러 <b>당점</b>을 찍고 공 밖을 <b>위아래로 끌어 큐를 세워요</b>(마세). 흰 공을 놓을 수 있을 때는 흰 공을 <b>끌어서</b> 옮겨요.",pc:"<b>큐 시점 / 위에서</b>로 보는 방향을, <b>◀ ▶</b>(또는 ← →)로 조금씩 돌리기를 해요. 가운데 동그란 단추나 <b>흰 공을 클릭</b>하면 <b>당점 시점</b>이 되어, 공을 클릭해 <b>당점</b>을 찍고 공 밖을 <b>위아래로 끌거나 ↑ ↓</b>로 큐를 세워요(마세). 흰 공을 놓을 수 있을 때는 흰 공을 <b>끌어서</b> 옮겨요."}],
  rules:["<b>8볼</b>: 민무늬(1~7)와 줄무늬(9~15) 중 먼저 넣은 쪽이 내 공. 내 공을 다 넣고 <b>8번</b>을 넣으면 이겨요. 셋 이상이면 두 팀으로 나눠요.",
    "<b>9볼</b>: 남은 공 중 <b>가장 작은 번호</b>를 먼저 맞혀야 해요. <b>9번</b>을 넣는 사람이 이겨요.",
    "공을 넣으면 한 번 더 쳐요. <b>파울</b>(흰 공이 빠짐, 아무 공도 못 맞힘, 틀린 공을 먼저 맞힘, 쿠션에 닿은 공 없음)이면 상대가 흰 공을 <b>원하는 곳에 놓고</b> 쳐요.",
    "차례마다 45초가 있어요."]},
carom:{title:"3구·4구",v:"1214b",goal:"구멍 없는 당구대에서 <b>내 공</b>(흰 공 또는 노란 공)으로 다른 공들을 맞혀 점수를 내요. 목표 점수를 먼저 내면 이겨요.",
  pages:[
   {h:"① 겨누기",m:"당구대를 <b>손가락으로 끌면</b> 큐가 돌아가고, 겨눌 곳을 <b>톡</b> 누르면 그쪽을 겨눠요. 겨눈 공이 가는 길과 맞은 공이 가는 쪽이 선으로 보여요.",pc:"당구대를 <b>마우스로 끌면</b> 큐가 돌아가고, 겨눌 곳을 <b>클릭</b>하면 그쪽을 겨눠요. 키보드 <b>← →</b>로 조금씩, <b>Shift</b>를 같이 누르면 아주 조금씩 돌아요."},
   {h:"② 당겨서 치기",m:"오른쪽 <b>당겨서 치기</b> 막대를 <b>아래로 끌었다 놓으면</b> 쳐요. 많이 당길수록 세게 쳐요. 끝까지 위로 되돌려 놓으면 치지 않아요.",pc:"오른쪽 <b>당겨서 치기</b> 막대를 <b>마우스로 아래로 끌었다 놓으면</b> 쳐요. 많이 당길수록 세게 쳐요. 끝까지 위로 되돌려 놓으면 치지 않아요."},
   {h:"③ 당점 시점",m:"<b>내 공을 톡</b> 누르거나 아래 동그란 단추를 누르면 카메라가 공 바로 뒤로 가요. <b>공을 누르거나 끌면</b> 그 자리에 <b>당점</b>(빨간 점)이 찍혀요. 노란 테두리 안이 칠 수 있는 곳이에요.",pc:"<b>내 공을 클릭</b>하거나 아래 동그란 단추를 누르면 카메라가 공 바로 뒤로 가요. <b>공을 클릭하거나 끌면</b> 그 자리에 <b>당점</b>(빨간 점)이 찍혀요. 노란 테두리 안이 칠 수 있는 곳이에요."},
   {h:"④ 큐 세우기 · 마세",m:"당점 시점에서 <b>공 밖을 위로 끌면</b> 큐가 서요(아래로 끌면 눕혀요). 30° 넘게 세우고 옆을 치면 공이 휘어 가고(<b>마세</b>), 휘는 길이 흰 선으로 미리 보여요. <b>됐어요</b>를 누르거나 바로 당겨서 쳐요.",pc:"당점 시점에서 <b>공 밖을 위로 끌거나 ↑</b> 키로 큐를 세워요(↓ 로 눕힘, Shift 와 함께 5°씩). 30° 넘게 세우고 옆을 치면 공이 휘어 가고(<b>마세</b>), 휘는 길이 흰 선으로 미리 보여요. <b>됐어요</b>(Esc)를 누르거나 바로 당겨서 쳐요."}],
  rules:["<b>4구</b>: 내 공으로 <b>빨간 공 둘</b>을 다 맞히면 1점, 한 번 더 쳐요. <b>상대 공</b>을 맞히면 파울(-1점).",
    "<b>3구</b>(쓰리쿠션): 내 공으로 다른 두 공을 다 맞히되, 두 번째 공에 닿기 전에 <b>쿠션에 3번 이상</b> 닿아야 1점.",
    "점수를 내면 한 번 더 쳐요. 목표 점수를 먼저 내면 이기고, 이닝이 다 끝나면 점수가 높은 편이 이겨요. 셋 이상이면 두 팀으로 나눠요.",
    "차례마다 45초가 있어요."]},
golf:{title:"골프",v:"1209d",goal:"모두가 같은 홀을 <b>동시에</b> 쳐요. 가장 <b>적게 친</b> 사람이 이겨요.",
  pages:[
   {h:"① 방향 잡기",m:"화면을 <b>옆으로 끌면</b> 치는 방향이 바뀌어요.",pc:"마우스를 <b>누른 채 옆으로 끌면</b> 치는 방향이 바뀌어요. 키보드 <b>← →</b>로도 돌려요."},
   {h:"② 당겨서 치기",m:"화면을 <b>아래로 당겼다 놓으면</b> 쳐요. 당긴 길이가 세기예요. 놓는 순간 <b>바늘이 가운데</b>면 똑바로 가고, 벗어나면 휘어요.",pc:"마우스를 <b>누른 채 아래로 당겼다 떼면</b> 쳐요. 당긴 길이가 세기예요. 떼는 순간 <b>바늘이 가운데</b>면 똑바로 가요."},
   {h:"③ 치기 취소",m:"당기다가 치기 싫어지면 손을 떼지 말고 <b>처음 누른 곳까지 다시 올려요</b>. 게이지에 <b>취소</b>가 뜨면 손을 놓아도 치지 않아요.",pc:"당기다가 치기 싫어지면 당기는 중에 <b>오른쪽 버튼을 클릭</b>하면 바로 취소돼요. 또는 버튼을 떼지 말고 <b>처음 누른 곳까지 다시 올려</b> 게이지에 <b>취소</b>가 뜰 때 떼도 치지 않아요."},
   {h:"④ 채 · 바람 · 지도",m:"아래 <b>◀ ▶</b>로 채(클럽)를 바꿔요. 홀 가까이 가면 퍼터가 나와요. 왼쪽 위는 <b>바람</b>과 공이 놓인 땅, 오른쪽 위는 <b>코스 지도</b>예요.",pc:"아래 <b>◀ ▶</b> 또는 키보드 <b>↑ ↓</b>로 채(클럽)를 바꿔요. 왼쪽 위는 <b>바람</b>과 공이 놓인 땅, 오른쪽 위는 <b>코스 지도</b>예요."}],
  rules:["물이나 코스 밖으로 가면 <b>벌타 1</b>을 받고 다시 쳐요. 한 홀은 기준 타수+4 에서 그만 쳐요.",
    "<b>바람</b>의 방향과 세기를 보고 치세요. 러프·벙커에서는 덜 날아가요.",
    "<b>공 날리기</b> 모드: 공과 홀이 커지고, 멈춰 있는 남의 공을 맞히면 날려 버려요(기록은 남지 않아요).",
    "차례마다 40초가 있어요."]},
hockey:{title:"에어하키",v:"1214",goal:"말렛으로 퍽을 쳐 <b>상대 골대</b>에 넣어요. 정한 점수(5·7·11점)를 먼저 넣으면 이겨요. 2명.",
  pages:[
   {h:"① 말렛 움직이기",m:"내 쪽 탁자를 <b>손가락으로 끌면</b> 말렛이 따라와요. 손가락에 가리지 않게 말렛이 손가락 조금 위에 있어요. 가운데 줄은 넘어갈 수 없어요.",pc:"<b>마우스를 움직이기만 하면</b> 말렛이 따라와요(누르지 않아도 돼요). 키보드 <b>← → ↑ ↓</b>나 <b>WASD</b>로도 움직여요."},
   {h:"② 퍽 치기",m:"말렛을 <b>빠르게 휘둘러</b> 퍽에 부딪히면 세게 날아가요. 벽에 튕겨 넣을 수도 있어요. 내 골대 앞을 지키는 것도 잊지 마세요.",pc:"마우스를 <b>빠르게 휘둘러</b> 퍽에 부딪히면 세게 날아가요. 벽에 튕겨 넣을 수도 있어요. 내 골대 앞을 지키는 것도 잊지 마세요."},
   {h:"③ 점수와 퍽 받기",t:"위쪽은 <b>점수판</b>(내 이름이 왼쪽)이에요. 골을 먹은 쪽이 퍽을 받아 다시 시작하고, 아래 글씨가 남은 준비 시간을 알려 줘요. 퍽이 한쪽에 <b>9초</b> 넘게 머물면 상대에게 넘어가요."}],
  rules:["퍽이 상대 골대 구멍으로 들어가면 1점이에요. 정한 점수를 먼저 넣으면 이겨요.",
    "말렛은 <b>내 쪽 절반</b>에서만 움직여요.",
    "골을 먹은 사람이 다음 퍽을 받아요. 한쪽에 퍽이 9초 넘게 머물면 상대에게 넘어가요.",
    "연결이 끊긴 사람은 잠시 뒤 방장 기기가 대신 막아 줘요. 결과에는 가장 빠른 슛(km/h)도 남아요."]},
tabletennis:{title:"탁구",v:"1214",goal:"라켓으로 공을 받아 넘겨요. <b>11점</b>(또는 7점)을 먼저 내면 한 게임을 이겨요. 2명.",
  pages:[
   {h:"① 라켓 움직이기",m:"화면을 <b>손가락으로 끌어</b> 라켓을 좌우·앞뒤로 움직여요. 공이 오는 길에 라켓을 두면 <b>저절로 받아쳐요</b>. 높이는 공에 맞춰 저절로 맞춰져요.",pc:"<b>마우스를 움직이면</b> 라켓이 따라와요(누르지 않아도 돼요). 공이 오는 길에 라켓을 두면 <b>저절로 받아쳐요</b>. 높이는 저절로 맞춰져요."},
   {h:"② 세게 · 방향",m:"공이 닿을 때 라켓을 <b>앞(위쪽)으로 휙</b> 밀면 세게, 그냥 두면 살살 넘어가요. <b>옆으로</b> 휘두르면 그쪽으로 가요. 너무 세면 밖으로, 낮은 공을 세게 치면 네트에 걸려요.",pc:"공이 닿을 때 마우스를 <b>위로 휙</b> 올리면 세게, 그냥 두면 살살 넘어가요. <b>옆으로</b> 휘두르면 그쪽으로 가요. 너무 세면 밖으로, 낮은 공을 세게 치면 네트에 걸려요."},
   {h:"③ 서브",m:"내 서브일 때 라켓을 <b>앞으로 휙</b> 밀면 서브해요. 아래 <b>서브</b> 단추를 누르면 보통 세기로 넣어요. 서브는 내 쪽에 한 번, 상대 쪽에 한 번 튀어요.",pc:"내 서브일 때 마우스를 <b>위로 휙</b> 올리거나 <b>스페이스바</b>(또는 <b>서브</b> 단추)를 누르면 서브해요. 서브는 내 쪽에 한 번, 상대 쪽에 한 번 튀어요."}],
  rules:["상대가 친 공은 <b>내 쪽에 한 번 튄 뒤</b> 받아쳐야 해요. 두 번 튀거나 못 받으면 상대 점수예요.",
    "친 공이 상대 쪽에 떨어지지 않으면(밖, 네트, 내 쪽) 상대 점수예요.",
    "서브는 <b>2점마다</b> 바뀌어요. "+"10:10(7점 게임은 6:6)부터는 2점 차가 날 때까지 하고, 서브도 1점마다 바뀌어요.",
    "대기실에서 7점·11점, 한 게임·3게임 중 2승을 골라요. 연결이 끊긴 사람은 잠시 뒤 방장 기기가 대신 쳐 줘요."]},
freecell:{title:"프리셀",v:"1215",goal:"모두 <b>같은 판</b>을 동시에 풀어요. 카드 52장을 무늬별로 A부터 K까지 <b>오른쪽 위 네 칸</b>에 올리면 다 맞춰요. 빨리 다 맞춘 사람이 1등이에요. 1~8명.",
  pages:[
   {h:"① 카드 옮기기",m:"카드를 <b>톡</b> 누르면 갈 만한 곳(올리기 → 이어 붙이기 → 빈 줄 → 빈칸)으로 저절로 가요. 원하는 곳이 따로 있으면 카드를 <b>끌어서</b> 놓으세요.",pc:"카드를 <b>클릭</b>하면 갈 만한 곳으로 저절로 가요. 원하는 곳이 있으면 <b>끌어서</b> 놓으세요. <b>Ctrl+Z</b> 는 되돌리기, <b>Esc</b> 는 고른 것 취소예요."},
   {h:"② 이어 붙이기 · 빈칸",t:"줄 맨 아래 카드에는 <b>색이 다르고 하나 작은</b> 카드를 붙일 수 있어요(빨강 9 위에 검정 8). 왼쪽 위 <b>빈칸 4개</b>에는 아무 카드나 한 장씩 잠시 둘 수 있어요. 이어진 묶음은 빈칸·빈 줄이 넉넉하면 한 번에 옮겨져요."},
   {h:"③ 남의 판 보기 · 순위",t:"위쪽 이름표에 모두가 <b>올린 장수</b>가 보여요. 이름표를 누르면 그 사람 판을 구경하고, <b>내 판으로</b>를 누르면 돌아와요. 아래 막대는 남은 시간이에요."}],
  rules:["모두 같은 배분 번호의 판을 받아요. 판 시간(5·10·15분)이 끝나거나 모두 끝내면 순위를 정해요.",
    "<b>시간제한 없음</b> 판은 모두 다 맞추거나 그만하면 끝나고(길어도 1시간), <b>점수가 높은 순</b>이에요. 올린 카드 1장에 10점, 다 맞추면 100점에 빠르기 점수(최대 900점, 4초마다 1점씩 줄어요). 처음 20분까지 중간에 들어올 수 있어요.",
    "다 맞춘 사람이 먼저(빨리 맞춘 순), 못 맞췄으면 <b>올린 카드가 많은 순</b>이에요. 올린 장수가 같으면 같은 등수예요.",
    "<b>더 옮길 카드가 없으면</b> 알려 줘요. 여럿이 하는 판에서는 그 자리에서 내 판이 끝나고 그때 올린 장수로 순위에 들어가요. 혼자 하기에서는 되돌리기나 그만하기를 고르면 돼요.",
    "한 번에 옮길 수 있는 장수는 (빈칸 수+1)×2<sup>빈 줄 수</sup>예요. 안전한 카드는 저절로 올라가요.",
    "<b>되돌리기</b>는 언제든 되지만 이동 수가 늘어요. 판 중간에도 1분 넘게 남았으면 들어와 같은 판을 처음부터 할 수 있어요(시간은 같이 끝나요).",
    "막히면 <b>힌트</b>(한 판에 3번)를 눌러 보세요. 다음에 옮길 카드와 놓을 곳을 알려 줘요. 좋은 수를 못 찾으면 횟수가 줄지 않아요."]},
spider:{title:"스파이더",v:"1215",goal:"모두 <b>같은 판</b>을 동시에 풀어요. 카드 104장을 <b>같은 무늬로 K부터 A까지</b> 이어 여덟 줄을 완성하면 다 맞춰요. 빨리 다 맞춘 사람이 1등이에요. 1~8명.",
  pages:[
   {h:"① 카드 옮기기",m:"앞면 카드를 <b>톡</b> 누르면 갈 만한 곳(같은 무늬 위 → 숫자만 맞는 곳 → 빈 줄)으로 저절로 가요. 원하는 곳이 따로 있으면 <b>끌어서</b> 놓으세요.",pc:"앞면 카드를 <b>클릭</b>하면 갈 만한 곳으로 저절로 가요. 원하는 곳이 있으면 <b>끌어서</b> 놓으세요. <b>Ctrl+Z</b> 는 되돌리기, <b>Esc</b> 는 고른 것 취소예요."},
   {h:"② 묶음 · 줄 완성",t:"카드는 <b>숫자가 하나 큰</b> 카드 위에 무늬와 상관없이 놓을 수 있어요. 하지만 한 번에 옮길 수 있는 묶음은 <b>같은 무늬로 이어진</b> 것뿐이에요. <b>K부터 A까지 같은 무늬 13장</b>이 이어지면 저절로 빠져 왼쪽 위에 쌓여요."},
   {h:"③ 더미 나누기 · 남의 판",t:"오른쪽 위 <b>더미</b>(또는 아래 <b>카드 나누기</b>)를 누르면 열 줄에 한 장씩 나눠요. 빈 줄이 있으면 못 나눠요. 위쪽 이름표를 누르면 그 사람 판을 구경해요."}],
  rules:["대기실에서 <b>1·2·4무늬</b>와 판 시간(10·15·20분)을 골라요. 모두 같은 배분 번호의 판을 받아요. 시간이 끝나거나 모두 끝내면 순위를 정해요.",
    "다 맞춘 사람이 먼저(빨리 맞춘 순), 못 맞췄으면 <b>완성한 줄이 많은 순</b>, 같으면 <b>뒤집은 카드가 많은 순</b>이에요(그것도 같으면 같은 등수).",
    "<b>되돌리기</b>는 카드를 뒤집거나 줄을 완성하거나 더미를 나누기 전까지만 돼요(뒷면을 보고 되돌릴 수 없게).",
    "판 중간에도 1분 넘게 남았으면 들어와 같은 판을 처음부터 할 수 있어요(시간은 같이 끝나요). 봇은 뒷면도 아는 셈이라 강하지만, 네 무늬는 봇도 자주 못 풀어요."]},
omok:{title:"오목",v:"1215",goal:"흑백 돌을 번갈아 놓아 가로·세로·대각선으로 <b>다섯 개를 먼저 잇는</b> 사람이 이겨요. 흑이 먼저 둬요. 2명, 봇전도 돼요.",
  pages:[
   {h:"① 돌 놓기",m:"둘 자리를 <b>톡</b> 누르면 흐린 돌이 보여요. 같은 자리를 <b>한 번 더</b> 누르거나 아래 <b>여기 두기</b>를 누르면 놓여요.",pc:"마우스를 올리면 흐린 돌이 보여요. 그 자리를 <b>클릭</b>하면 바로 놓여요."},
   {h:"② 금지된 자리",t:"규칙에 따라 둘 수 없는 자리(<b>삼삼</b> 등)에는 판에 <b>빨간 ×</b>가 보여요. 눌러도 놓이지 않고 왜 안 되는지 알려 줘요."},
   {h:"③ 다섯 줄 · 시간",t:"다섯 개가 이어지면 그 줄이 <b>금빛 고리</b>로 빛나고 판이 끝나요. 아래 막대가 한 수 남은 시간이에요. 넘기면 저절로 한 수를 둬 줘요."}],
  rules:["대기실에서 규칙을 골라요. <b>자유룰</b>: 금지 없음, 여섯 개 이상 이어도 이김. <b>일반룰</b>(기본): 흑백 모두 삼삼 금지, 딱 다섯 개만 이김. <b>렌주룰</b>: 흑만 삼삼·사사·장목 금지, 흑은 딱 다섯 개, 백은 다섯 개 이상이면 이김.",
    "<b>삼삼</b>은 한 수로 열린 삼(양쪽이 막히지 않은 셋) 두 줄을 한꺼번에 만드는 수예요. 그 수로 바로 다섯이 되면 금지가 아니에요.",
    "한 수 시간은 20·30·60초 중에 골라요. 넘기면 저절로 한 수를 두고, <b>세 번 잇달아</b> 넘기면 져요. <b>기권</b>은 두 번 눌러야 돼요.",
    "첫 판 흑은 무작위, <b>한 판 더</b> 하면 흑백이 바뀌어요. 판이 가득 차면 무승부예요.",
    "봇전에서는 <b>무르기</b>(내 수와 봇 수를 한 수씩 되돌림)를 쓸 수 있어요. 무르기를 쓴 판은 기록하지 않아요."]},
alkkagi:{title:"알까기",v:"1215b",goal:"바둑판 위의 <b>내 알을 튕겨</b> 상대 알을 판 밖으로 떨어뜨려요. 상대 알을 <b>먼저 다 떨어뜨리면</b> 이겨요. 1:1(봇전 가능).",
  pages:[
   {h:"① 알 튕기기",m:"내 차례에 <b>내 알을 누른 채 뒤로 당겼다가</b> 손을 떼면 당긴 반대쪽으로 튕겨 나가요. 많이 당길수록 세게 나가요. 조금만 당기고 떼면 안 쳐요.",pc:"내 차례에 <b>내 알을 마우스로 누른 채 뒤로 끌었다가</b> 놓으면 끈 반대쪽으로 튕겨 나가요. 많이 끌수록 세요. 노란 화살표가 나갈 쪽이에요."},
   {h:"② 떨어뜨리기 · 차례",t:"알의 가운데가 <b>판 끝을 넘으면</b> 떨어져요. 내 알도 떨어질 수 있으니 조심해요. 한 번 치면 차례가 넘어가요. 대기실에서 <b>한 번 더</b>를 고르면 상대 알만 떨어뜨렸을 때 한 번 더 쳐요."},
   {h:"③ 이기기 · 시간",t:"상대 알을 다 떨어뜨리면 이겨요. 마지막 내 알과 상대 알이 <b>함께</b> 떨어지면 친 사람이 져요. 한 차례는 30초, 세 번 잇달아 넘기면 져요."}],
  rules:["한 사람 알 수는 대기실에서 <b>5·8·10알</b> 중에 골라요(처음은 8알). 흑과 백은 제비뽑기로 정하고 흑이 먼저 쳐요.",
    "알의 가운데가 판 끝을 넘으면 떨어진 거예요. 내 알이 떨어져도 되돌리지 않아요.",
    "두 사람이 합쳐 80번을 쳐도 끝나지 않으면 <b>남은 알이 많은 쪽</b>이 이기고, 같으면 무승부예요.",
    "<b>한 번 더</b> 규칙을 켜면 상대 알만 떨어뜨리고 내 알은 안 떨어졌을 때 한 번 더 쳐요.",
    "판에서 나가거나 시간을 세 번 잇달아 넘기면 져요."]},
curling:{title:"컬링",v:"1217",goal:"빨강 편과 노랑 편이 번갈아 돌을 밀어 <b>하우스(과녁) 가운데</b>에 더 가까이 붙여요. 엔드가 끝날 때 가운데에 가장 가까운 돌의 편만 점수를 받아요. 2~4명(1:1, 2:2), 봇전도 돼요.",
  pages:[
   {h:"① 방향 · 회전 고르기",m:"아래 <b>방향 막대</b>나 <b>◀ ▶</b> 로 던지는 각도를 고르면 파란 고리(<b>브룸</b>)가 따라 움직여요. 얼음이나 오른쪽 위 <b>하우스 지도</b>를 눌러 브룸을 바로 옮겨도 돼요. 돌은 회전 쪽으로 휘니까, <b>↺ 왼쪽 회전 · 오른쪽 회전 ↻</b> 를 고르면 겨누기를 반대쪽으로 조금 두세요.",pc:"아래 <b>방향 막대</b>, <b>◀ ▶</b>, <b>←→</b> 키(Shift 는 조금씩)로 던지는 각도를 골라요. 얼음이나 오른쪽 위 <b>하우스 지도</b>를 클릭·끌어서 파란 고리(<b>브룸</b>)를 바로 옮겨도 돼요. 돌은 회전 쪽으로 휘니까 겨누기를 반대쪽으로 조금 두세요."},
   {h:"② 힘 고르기 · 던지기",m:"아래 <b>힘 막대</b>를 끌고 <b>−/+</b> 로 다듬어요. 막대 위 글이 돌이 어디쯤 멈출지(가드·하우스·쳐 내기) 알려 줘요. 고르면 <b>던지기</b>.",pc:"아래 <b>힘 막대</b>를 끌거나 <b>↑↓</b> 키로 고르고(Shift 는 조금씩), <b>Enter</b> 나 <b>던지기</b>로 던져요. 막대 위 글이 돌이 어디쯤 멈출지 알려 줘요."},
   {h:"③ 쓸기(스위핑)",m:"우리 편 돌이 미끄러지는 동안 얼음이나 <b>쓸기</b> 판을 손가락으로 <b>빠르게 문지르면</b> 쓸어요. 쓰는 동안 돌이 <b>더 멀리</b> 가고 <b>덜 휘어요</b>. 문지르기를 멈추면 쓸기도 멈춰요. 2:2 에서는 같은 편 누구나 쓸 수 있어요.",pc:"우리 편 돌이 미끄러지는 동안 얼음 위에서 마우스를 <b>누른 채 이리저리 문지르면</b> 쓸어요(<b>스페이스</b>를 누르고 있어도 돼요). 쓰는 동안 돌이 <b>더 멀리</b> 가고 <b>덜 휘어요</b>."}],
  rules:["한 편이 엔드마다 돌 4개(대기실에서 6개도)를 번갈아 던져요. 2:2 는 같은 편이 반씩 나눠 던져요. 판은 2·4·6엔드.",
    "엔드가 끝나면 가운데(버튼)에 <b>가장 가까운 돌의 편</b>만, 상대 돌 가운데 가장 가까운 것보다 <b>안쪽에 있는 돌 수만큼</b> 점수를 받아요. 하우스 밖 돌은 세지 않아요. 아무도 하우스에 없으면 <b>블랭크 엔드</b>.",
    "<b>해머</b>(엔드의 마지막 돌)는 점수를 못 낸 편이 다음 엔드에 가져요. 블랭크면 그대로예요. 해머 없는 편이 점수를 내면 <b>스틸</b>.",
    "먼 쪽 <b>빨간 호그 선</b>을 넘지 못한 돌은 빼요(다른 돌을 맞혔으면 남아요). 옆 판자에 닿거나 하우스 뒤 줄을 넘어가면 빠져요.",
    "점수가 같으면 연장 1엔드, 그래도 같으면 무승부예요. 차례마다 30초, 넘기면 힘없이 굴러 빠져요."]},
quiz:{title:"퀴즈쇼",v:"1216",goal:"한국사·세계사·과학·지리·우리말·예술·수학·생활 상식·스포츠 등 <b>11가지 분야</b>의 상식 문제 <b>30개</b>를 다 같이 풀어요. 보기 <b>A·B·C·D</b> 가운데 하나를 고르고, <b>가장 많이 맞힌 사람</b>이 1등이에요. 1~20명.",
  pages:[
   {h:"① 문제 읽고 고르기",m:"문제가 먼저 나오고 곧 보기 <b>A·B·C·D</b> 가 나와요. 위 <b>숫자와 노란 막대</b>가 남은 시간이에요. 하나를 <b>톡</b> 누르면 끝, <b>한 번 고르면 못 바꿔요</b>.",pc:"문제가 먼저 나오고 곧 보기 <b>A·B·C·D</b> 가 나와요. 위 <b>숫자와 노란 막대</b>가 남은 시간이에요. 보기를 <b>클릭</b>하거나 키보드 <b>A·B·C·D</b>(또는 <b>1·2·3·4</b>)를 눌러요. <b>한 번 고르면 못 바꿔요</b>."},
   {h:"② 정답 공개",t:"모두 고르거나 시간이 끝나면 <b>정답</b>이 공개돼요. 보기마다 <b>몇 명이 골랐는지</b>, 누가 골랐는지(자리 색 점), 문제의 <b>근거</b>가 보여요. 고르는 동안에는 남이 고른 답이 안 보여요."},
   {h:"③ 자리와 탈락 모드",t:"아래 자리는 <b>판에 있는 사람 수만큼</b> 보이고, 숫자는 맞힌 수예요. <b>틀리면 탈락</b> 모드에서는 틀리거나 시간 안에 못 고르면 탈락해요(맞힌 것까지 점수). 위 <b>순위</b> 단추로 지금 순위를, 판이 끝나면 <b>문제 다시 보기</b>로 정답과 근거를 다시 볼 수 있어요."}],
  rules:["대기실이나 혼자 하기에서 <b>모드</b>(끝까지 30문제 · 틀리면 탈락)와 문제마다 <b>생각할 시간</b>(10·15·20초)을 골라요. 한 판 30문제는 분야가 고르게 섞이고, 앞쪽은 쉬운 문제, 뒤로 갈수록 어려운 문제예요.",
    "<b>등수</b>: 맞힌 수가 많은 순, 같으면 <b>맞힌 문제에 걸린 시간을 더한 값</b>이 짧은 순이에요. 점수는 맞힌 수(0~30)예요.",
    "<b>끝까지 30문제</b>: 틀려도 30문제를 모두 풀어요. <b>틀리면 탈락</b>: 틀리거나 못 고르면 그 문제에서 탈락하고, 살아남은 사람이 있는 동안 <b>30번째 문제까지</b> 계속해요. 남은 사람이 모두 같은 문제에서 틀리면 거기서 끝나요.",
    "판이 시작되면 <b>새로 들어올 수 없어요</b>. 공개 방은 구경할 수 있고, 판이 끝나 대기실로 돌아가면 같이 할 수 있어요. 최대 20명(봇 포함).",
    "모든 문제에는 근거 자료가 적혀 있어요. 틀린 곳이 보이면 의견함으로 알려 주세요. 대기실·게임 화면의 <b>음량</b>에서 배경음과 효과음 크기를 따로 바꿀 수 있어요."]},
mines:{title:"지뢰찾기 대전",v:"1215",goal:"모두 <b>같은 판</b>을 동시에 풀어요. 숫자를 보고 <b>지뢰가 없는 칸을 모두 열면</b> 다 찾은 거예요. 빨리 다 찾은 사람이 1등이에요. 1~8명.",
  pages:[
   {h:"① 칸 열기",m:"닫힌 칸을 <b>톡</b> 누르면 열려요. 숫자는 <b>둘레 8칸에 숨은 지뢰 수</b>예요. 0이면 둘레가 저절로 넓게 열려요. 판이 크면 손가락으로 <b>밀어서</b> 봐요.",pc:"닫힌 칸을 <b>왼쪽 클릭</b>하면 열려요. 숫자는 <b>둘레 8칸에 숨은 지뢰 수</b>예요. 0이면 둘레가 저절로 넓게 열려요."},
   {h:"② 깃발 꽂기",m:"지뢰 같은 칸은 <b>길게 꾹</b> 누르거나, 아래 <b>깃발 모드</b>를 켜고 톡 누르면 깃발이 꽂혀요. 깃발 칸은 실수로 열리지 않아요.",pc:"지뢰 같은 칸은 <b>오른쪽 클릭</b>으로 깃발을 꽂아요. <b>F</b> 키로 깃발 모드를 켜고 끌 수도 있어요. 깃발 칸은 실수로 열리지 않아요."},
   {h:"③ 둘레 한 번에 열기 · 남의 판",m:"숫자만큼 둘레에 깃발을 꽂았으면 그 <b>숫자를 톡</b> 눌러 나머지 둘레를 한 번에 열어요. 위쪽 이름표를 누르면 그 사람 판을 구경해요.",pc:"숫자만큼 둘레에 깃발을 꽂았으면 그 <b>숫자를 클릭</b>(또는 가운데 클릭)해 나머지 둘레를 한 번에 열어요. 위쪽 이름표를 누르면 그 사람 판을 구경해요."},
   {h:"④ 차례 모드",t:"대기실이나 혼자 하기에서 방식을 <b>차례 모드</b>로 고르면, 순서를 정해 <b>한 판을 돌아가며 한 칸씩</b> 열어요. 내 차례에 15초 안에 닫힌 칸 하나를 여세요. <b>지뢰를 열면 탈락</b>이고, 마지막까지 살아남은 사람이 1등이에요."}],
  rules:["대기실에서 판 크기(<b>초급 9×9 지뢰 10</b> · <b>중급 16×16 지뢰 40</b> · <b>고급 30×16 지뢰 99</b>)와 판 시간(5·10·15분)을 골라요. 모두 같은 번호의 판을 받아요.",
    "가운데 칸은 처음부터 열려 있고, 판은 <b>생각만으로 끝까지 풀리는 판</b>(찍지 않아도 되는 판)으로 골라요.",
    "<b>지뢰를 밟아도 판은 계속돼요.</b> 대신 밟을 때마다 시간에 <b>10초</b>가 더해져요. 깃발은 내 화면에만 있어요.",
    "다 찾은 사람이 먼저(걸린 시간+밟은 벌칙이 짧은 순), 못 찾았으면 <b>연 칸이 많은 순</b>, 같으면 덜 밟은 순이에요. 판 중간에도 1분 넘게 남았으면 들어와 같은 판을 처음부터 할 수 있어요(시간은 같이 끝나요).",
    "<b>차례 모드</b>: 판은 초급 9×9 지뢰 18 · 중급 12×12 지뢰 34 · 고급 16×16 지뢰 60이고 찍어야 할 때도 있어요. 시간이 다 되면 아무 칸이나 저절로 열려요. 판을 다 열었는데 둘 이상 살아 있으면 살아남은 사람끼리 새 판으로 이어 가요(5판째까지, 그 뒤엔 공동 1등). 늦게 탈락할수록 등수가 높고, 판 중간 참가는 없어요(구경은 돼요). 점수는 등수 점수에 <b>내 차례에 연 안전한 칸×10</b>을 더해요(0이라 둘레가 저절로 열린 칸도 내 몫이라, 먼저 탈락해도 연 만큼 점수가 남아요)."]},
ludo:{title:"루도",v:"1209",goal:"주사위를 굴려 내 말 4개를 한 바퀴 돌리고, 내 색 <b>도착 칸</b>에 먼저 다 넣으면 이겨요. 2~4명.",
  pages:[
   {h:"① 주사위 굴리기",m:"내 차례가 되면 아래 <b>주사위 굴리기</b>를 눌러요. 판 옆의 주사위를 눌러도 돼요.",pc:"내 차례가 되면 <b>주사위 굴리기</b>를 클릭하거나 <b>스페이스바</b>를 눌러요."},
   {h:"② 말 고르기",m:"움직일 수 있는 말에 <b>테두리</b>가 생겨요. 옮길 말을 <b>톡</b> 누르세요. <b>빨간 테두리</b>는 상대를 잡을 수 있는 말이에요. 움직일 말이 하나뿐이면 저절로 움직여요.",pc:"움직일 수 있는 말에 <b>테두리</b>가 생겨요. 옮길 말을 <b>클릭</b>하세요. <b>빨간 테두리</b>는 상대를 잡을 수 있는 말이에요. 움직일 말이 하나뿐이면 저절로 움직여요."},
   {h:"③ 도착 칸 · 잡기",t:"한 바퀴 돈 말은 내 색 <b>도착 칸</b>으로 들어가요. 여기만 안전해요. 상대 말이 있는 칸에 멈추면 그 말을 <b>집으로 돌려보내요</b>. 위쪽 동그라미는 도착한 말 수, 아래 노란 줄은 남은 시간이에요."}],
  rules:["집에 있는 말은 <b>6</b>이 나와야 꺼낼 수 있어요. <b>6이 나오면 한 번 더</b> 굴려요.",
    "상대 말이 있는 칸에 멈추면 그 말을 <b>집으로 돌려보내요</b>. 출발 칸에서도 잡혀요. 안전한 곳은 내 색 도착 칸뿐이에요.",
    "내 말끼리는 한 칸에 <b>겹칠 수 없어요</b>. 도착 칸을 넘는 수로는 못 가요.",
    "건너뛰기, 말 꺼내기, 끝나는 조건은 대기실에서 방장이 골라요. 차례마다 20초, 시간이 지나면 저절로 둬요."]},
yut:{title:"윷놀이",v:"1214",goal:"윷을 던져 나온 만큼 말을 옮겨요. 내 말을 <b>먼저 다 내보내면</b> 이겨요. <b>순정 윷놀이</b>와 재주 카드를 쓰는 <b>재주 윷놀이</b>가 있어요. 2~4명.",
  pages:[
   {h:"① 윷 던지기",m:"내 차례가 되면 아래 <b>윷 던지기</b>를 누르거나 판 앞의 <b>윷가락</b>을 눌러요. <b>윷·모</b>가 나오면 한 번 더 던져요.",pc:"내 차례가 되면 <b>윷 던지기</b>를 클릭하거나 <b>스페이스바</b>를 눌러요. 판 앞의 <b>윷가락</b>을 클릭해도 돼요. <b>윷·모</b>가 나오면 한 번 더 던져요."},
   {h:"② 결과 고르고 말 옮기기",m:"모아 둔 결과가 아래에 단추로 보여요. 쓸 결과를 <b>톡</b> 고른 뒤, 테두리가 생긴 말을 누르면 그만큼 가요. <b>빨간 테두리</b>는 상대 말을 잡을 수 있는 말이에요.",pc:"모아 둔 결과가 아래에 단추로 보여요. 쓸 결과를 <b>클릭</b>하거나 숫자 키 <b>1~5</b>로 고른 뒤, 테두리가 생긴 말을 클릭해요. <b>빨간 테두리</b>는 상대를 잡을 수 있는 말이에요."},
   {h:"③ 새 말 · 업기 · 지름길",t:"아직 안 나간 말은 쟁반에 있어요. 쟁반의 말이나 <b>새 말 내기</b>를 누르면 판에 들어가요. 내 말 위에 멈추면 <b>업혀서</b> 같이 가요. <b>모·뒷모·방(가운데)</b>에 딱 멈추면 다음엔 대각선 <b>지름길</b>로 가요."},
   {h:"④ 재주 카드 (재주 윷놀이)",m:"아래 카드를 누르면 설명이 나오고 <b>쓰기</b>로 써요. 내 차례에 한 장만 쓸 수 있어요. <b>회오리</b>는 밀어낼 상대 말을, <b>덫</b>은 놓을 빈 칸을 눌러 골라요.",pc:"아래 카드를 클릭하면 설명이 나오고 <b>쓰기</b>로 써요. 내 차례에 한 장만 쓸 수 있어요. <b>회오리</b>는 밀어낼 상대 말을, <b>덫</b>은 놓을 빈 칸을 클릭해 골라요. <b>Esc</b>로 그만둬요."}],
  rules:["<b>도</b> 1칸 · <b>개</b> 2칸 · <b>걸</b> 3칸 · <b>윷</b> 4칸 · <b>모</b> 5칸. 윷·모가 나오면 한 번 더 던지고, 모은 결과를 원하는 순서로 써요.",
    "<b>빽도</b>(‘뒤’ 표시 가락만 뒤집힘): 판 위 말 하나가 한 칸 뒤로 가요. 판 위에 말이 없으면 버려요. 대기실에서 끌 수 있어요.",
    "상대 말이 있는 칸에 멈추면 <b>잡아서</b> 처음으로 돌려보내고 한 번 더 던져요. 업힌 말은 같이 잡혀요.",
    "오른쪽 아래 <b>참먹이</b>를 <b>지나야</b> 말이 나요. 참먹이에 딱 멈추면 그 자리에 서 있어요.",
    "<b>재주 윷놀이</b>: 처음에 카드 1장, 노란 육각 테두리 <b>보물 칸</b>에 멈추면 1장 더(최대 2장). 한 번 더 · 점지(도·개·걸 고르기) · 순풍(개 하나 덤) · 다시 던지기 · 회오리(상대 말 3칸 뒤로) · 덫(상대가 멈추면 처음으로).",
    "차례마다 25초가 있고, 시간이 지나면 저절로 둬요."]},
yacht:{title:"요트 다이스",v:"1209w",goal:"주사위 5개로 족보를 만들어 <b>12칸</b>을 채워요. 총점이 가장 높으면 이겨요. 모두 <b>동시에</b> 굴려요.",
  pages:[
   {h:"① 흔들기",m:"아래 <b>흔들기</b>(또는 나무 컵)를 누르면 주사위가 컵에 들어가 흔들려요. 시간 제한은 없어요.",pc:"<b>흔들기</b>(또는 나무 컵)를 클릭하거나 <b>스페이스바</b>를 누르면 주사위가 컵에 들어가 흔들려요."},
   {h:"② 던지기 · 취소",m:"<b>던지기</b>를 누르면 컵이 기울며 주사위가 쏟아져요. <b>취소</b>하면 굴린 횟수를 쓰지 않아요. 한 차례에 <b>3번까지</b> 던져요.",pc:"<b>던지기</b>(또는 <b>스페이스바</b>)로 쏟고, <b>취소</b>(또는 <b>Esc</b>)하면 굴린 횟수를 쓰지 않아요. 한 차례에 <b>3번까지</b> 던져요."},
   {h:"③ 주사위 고정 · 다시 흔들기",m:"남길 <b>주사위를 톡</b> 누르면 아래 칸에 고정돼요. 다시 누르면 풀려요. <b>다시 흔들기</b>는 고정 안 한 주사위만 굴려요.",pc:"남길 주사위를 <b>클릭</b>하거나 숫자 <b>1~5</b> 키를 누르면 아래 칸에 고정돼요. 다시 누르면 풀려요. <b>다시 흔들기</b>는 고정 안 한 주사위만 굴려요."},
   {h:"④ 점수 칸에 적기",m:"점수판의 <b>노란 칸</b>이 지금 적을 수 있는 점수, <b>가장 밝은 칸</b>이 추천이에요. 한 칸을 톡 누르면 적혀요. 위의 작은 판을 누르면 다른 사람 판이 크게 보여요.",pc:"점수판의 <b>노란 칸</b>이 지금 적을 수 있는 점수, <b>가장 밝은 칸</b>이 추천이에요. 한 칸을 클릭하면 적혀요. 위의 작은 판을 클릭하면 다른 사람 판이 크게 보여요."}],
  rules:["한 차례에 <b>최대 3번</b> 굴려요. 차례마다 12칸 중 <b>한 칸</b>을 골라 적어요. 맞지 않는 칸에 적으면 0점이에요.",
    "<b>Aces~Sixes</b>: 그 눈의 합. 여섯 칸 합이 <b>63점 이상이면 +35</b>.",
    "<b>Choice</b>: 5개의 합. <b>4 of a Kind</b>: 같은 눈 4개 이상이면 5개의 합. <b>Full House</b>: 3개+2개면 5개의 합.",
    "<b>S. Straight</b>: 4개 연속 15점. <b>L. Straight</b>: 5개 연속 30점. <b>Yacht</b>: 5개 모두 같으면 50점.",
    "방에서 90초 동안 아무것도 안 하면 자동으로 둬요."]},
blackjack:{title:"블랙잭",v:"1216",goal:"카드 합을 <b>21에 가깝게</b> 만들어 딜러를 이겨요. 1,000칩으로 시작해 6라운드 뒤 칩이 가장 많은 사람이 1등. 1~4명, 봇전도 돼요.",
  pages:[
   {h:"① 베팅하기",m:"아래 칩을 <b>톡톡</b> 눌러 걸 만큼 쌓고 <b>[베팅]</b>을 눌러요. 10칩부터 500칩까지 걸 수 있어요. <b>[지난번]</b>은 앞 라운드와 같은 금액이에요.",pc:"아래 칩을 <b>클릭</b>해(키보드 <b>1 2 3 4</b>) 걸 만큼 쌓고 <b>[베팅]</b> 또는 <b>Enter</b>를 눌러요. 10칩부터 500칩까지 걸 수 있어요."},
   {h:"② 더 받을까, 멈출까",m:"<b>[히트]</b>는 한 장 더, <b>[스탠드]</b>는 그만 받기, <b>[더블]</b>은 건 칩을 두 배로 하고 딱 한 장만 더 받기예요. 내 카드 위 숫자가 지금 합이에요.",pc:"<b>[히트]</b>(H)는 한 장 더, <b>[스탠드]</b>(S)는 그만 받기, <b>[더블]</b>(D)은 건 칩을 두 배로 하고 딱 한 장만 더 받기예요. 내 카드 위 숫자가 지금 합이에요."},
   {h:"③ 딜러와 비교",t:"모두 끝나면 딜러가 가린 카드를 열고, 합이 <b>17 이상</b>이 될 때까지 받아요. 딜러보다 높거나 딜러가 21을 넘으면 건 만큼 벌어요."}],
  rules:["J·Q·K는 10, A는 1이나 11 중 유리한 쪽으로 세요. 21을 넘으면 <b>버스트</b>로 바로 져요.",
    "처음 두 장이 21이면 <b>블랙잭</b>, 건 칩의 1.5배를 벌어요. 딜러와 합이 같으면 무승부로 칩을 돌려받아요.",
    "칩을 다 잃으면 탈락하고, 끝까지 구경할 수 있어요.",
    "친구와 할 때는 베팅 20초, 차례 25초가 있어요. 혼자 하기에는 시간 제한이 없어요.",
    "칩은 판마다 새로 받는 놀이용 숫자예요. <b>현금 가치가 없고</b> 사고팔 수 없어요."]},
holdem:{title:"텍사스 홀덤",v:"1216",goal:"내 카드 2장과 바닥 카드 5장으로 <b>가장 센 다섯 장</b>을 만들어요. 1,000칩으로 시작해 10판 뒤 칩이 가장 많은 사람이 1등. 2~4명, 봇전도 돼요.",
  pages:[
   {h:"① 내 카드와 바닥 카드",t:"아래 큰 두 장이 <b>나만 보는 카드</b>예요. 바닥 카드는 3장, 1장, 1장 순서로 열리고 그때마다 돌아가며 칩을 걸어요. 지금 만들어진 족보는 단추 위 <b>내 패</b>에 나와요."},
   {h:"② 폴드 · 콜 · 레이즈",m:"<b>[콜]</b>은 앞사람만큼 걸고 따라가기, <b>[레이즈]</b>는 더 올리기, <b>[폴드]</b>는 이번 판 포기예요. 아무도 걸지 않았으면 <b>[체크]</b>로 넘겨요.",pc:"<b>[콜]</b>(C)은 앞사람만큼 걸고 따라가기, <b>[레이즈]</b>(R)는 더 올리기, <b>[폴드]</b>(F)는 이번 판 포기예요. 아무도 걸지 않았으면 <b>[체크]</b>(C)로 넘겨요."},
   {h:"③ 올릴 금액 고르기",m:"막대를 끌거나 <b>[최소] [팟 절반] [팟] [올인]</b>을 누르면 올릴 금액이 바뀌어요. 올인은 <b>두 번</b> 눌러야 걸려요. <b>[족보]</b>에서 카드 순위를 볼 수 있어요.",pc:"막대를 끌거나 <b>[최소] [팟 절반] [팟] [올인]</b>을 클릭하면 올릴 금액이 바뀌어요. 올인은 <b>두 번</b> 눌러야 걸려요. <b>[족보]</b>에서 카드 순위를 볼 수 있어요."}],
  rules:["센 순서: 로열 플러시 · 스트레이트 플러시 · 포카드 · 풀 하우스 · 플러시 · 스트레이트 · 트리플 · 투 페어 · 원 페어 · 하이 카드.",
    "<b>D</b> 단추 다음 두 사람이 <b>블라인드</b>(10·20칩)를 먼저 내요. 3판마다 두 배로 올라요.",
    "나 말고 모두 폴드하면 카드를 보이지 않고 이겨요. 올인한 사람은 자기가 낸 만큼까지만 겨뤄요(나머지는 남은 사람끼리).",
    "칩을 다 잃으면 탈락해요. 친구와 할 때는 차례마다 30초, 시간이 지나면 체크나 폴드로 넘어가요.",
    "칩은 판마다 새로 받는 놀이용 숫자예요. <b>현금 가치가 없고</b> 사고팔 수 없어요."]},
onecard:{title:"원카드",v:"1209",goal:"손에 든 카드를 <b>먼저 다 내면</b> 이겨요. 2~8명.",
  pages:[
   {h:"① 낼 카드 고르기",m:"가운데 <b>맨 위 카드</b>와 무늬나 숫자가 같은 카드를 낼 수 있어요. 낼 수 있는 카드는 <b>밝게 위로</b> 올라와요. 하나를 톡 누르세요.",pc:"가운데 <b>맨 위 카드</b>와 무늬나 숫자가 같은 카드를 낼 수 있어요. 낼 수 있는 카드는 <b>밝게 위로</b> 올라와요. 하나를 클릭하세요."},
   {h:"② 내기",m:"고른 카드를 <b>한 번 더 톡</b> 하거나 <b>[내기]</b>를 누르면 내요.",pc:"고른 카드를 <b>한 번 더 클릭</b>하거나 <b>[내기]</b> 또는 <b>Enter</b>를 누르면 내요."},
   {h:"③ 가져오기 · 정렬",m:"낼 카드가 없으면 <b>[한 장 가져오기]</b>, 공격을 받았는데 막을 수 없으면 <b>[n장 먹기]</b>를 눌러요. <b>무늬순</b>을 누르면 손패 정렬이 바뀌어요.",pc:"낼 카드가 없으면 <b>[한 장 가져오기]</b>, 공격을 막을 수 없으면 <b>[n장 먹기]</b>를 클릭해요. <b>무늬순</b>을 누르면 손패 정렬이 바뀌어요."}],
  rules:["조커는 언제든 낼 수 있어요. 낼 카드가 없으면 한 장 가져와요.",
    "공격: 2는 2장, A는 3장, ♠A·흑백 조커 5장, 컬러 조커 7장. 더 센 공격 카드로 받아치거나, 같은 무늬 3으로 2 공격을 막아요.",
    "J 건너뛰기, Q 방향 바꾸기, K 한 번 더, 7 무늬 바꾸기(창에서 무늬를 골라요).",
    "카드가 2장일 때 내기 전에 <b>[라스트 카드!]</b>를 눌러야 해요. 안 누르면 다른 사람이 <b>[잡기!]</b>로 2장을 먹일 수 있어요. 20장 이상이면 파산.",
    "처음이라면 <b>혼자 하기</b> 안의 <b>처음 해 보기</b>로 코치와 한 판 해 보세요."]}
};
var cfg=null,data=null,el=null,dev="pc",pg=0,PAGES=[],x0=null;
function $(id){return document.getElementById(id);}
function isTouch(){
  var mm=window.matchMedia?function(q){return window.matchMedia(q).matches;}:function(){return false;};
  if(mm("(any-pointer:fine)")&&!mm("(pointer:coarse)")) return false;   /* 마우스 컴퓨터(터치 노트북도 마우스가 주 입력이면 PC) */
  if(mm("(pointer:coarse)")) return true;
  return (navigator.maxTouchPoints||0)>0&&!mm("(hover:hover)");
}
function css(){
  if($("g3hCss"))return;var s=document.createElement("style");s.id="g3hCss";
  s.textContent=
  ".g3hBtn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1.5px solid var(--acc,#f2b63c);background:rgba(242,182,60,.12);color:var(--acc,#f2b63c);border-radius:999px;font-weight:800;letter-spacing:.4px;cursor:pointer;font-family:inherit;line-height:1}"+
  ".g3hBtn i{font-style:normal;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--acc,#f2b63c);color:var(--acc-ink,#221a05);font-size:13px;font-weight:900}"+
  ".g3hBtn:hover,.g3hBtn:focus-visible{background:rgba(242,182,60,.24)}"+
  ".g3hBtn.big{padding:11px 16px;font-size:15px;min-height:46px;width:100%}"+
  ".g3hBtn.big small{font-size:12px;font-weight:600;opacity:.85;letter-spacing:0}"+
  ".g3hBtn.mid{padding:7px 12px;font-size:13px;min-height:36px;align-self:flex-start}"+
  ".g3hBtn.hud{padding:5px 10px 5px 6px;font-size:12px;min-height:34px;white-space:nowrap;flex:none}"+
  "#hud .bar>.btn{white-space:nowrap;flex:none}#hud .bar>#hMode{min-width:0}"+
  ".g3hBtn.hud i{width:18px;height:18px;font-size:12px}"+
  "@media (max-width:430px){.g3hBtn.hud{font-size:10px;letter-spacing:.2px;padding:3px 8px 3px 4px;gap:4px;line-height:1.05}.g3hBtn.hud span{display:block;width:47px;white-space:normal;text-align:left}}"+
  "@media (max-width:359px){.g3hBtn.hud span{display:none}.g3hBtn.hud{padding:5px 8px;gap:0}.g3hBtn.hud:after{content:'HOW';margin-left:4px}}"+
  "#g3h{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:10px;background:rgba(6,9,13,.78)}"+
  "#g3h .g3hBox{width:min(980px,100%);height:min(100%,860px);background:var(--panel,#16202a);border:1px solid var(--line,rgba(255,255,255,.12));border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;color:var(--ink,#eef2f6)}"+
  "#g3h .g3hTop{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#g3h .g3hTop b{font-size:12px;letter-spacing:1.2px;color:var(--acc,#f2b63c)}#g3h .g3hTop .t{font-weight:800;font-size:16px}#g3h .g3hTop .grow{flex:1}"+
  "#g3h .g3hNo{font-size:12px;color:var(--dim,#9aa7b4)}"+
  "#g3h .g3hDev{display:inline-flex;border:1px solid var(--line,rgba(255,255,255,.12));border-radius:999px;overflow:hidden;font-weight:600}"+
  "#g3h .g3hDev button{appearance:none;border:0;background:transparent;color:var(--dim,#9aa7b4);font:inherit;font-size:12px;padding:5px 11px;cursor:pointer}"+
  "#g3h .g3hDev button.on{background:var(--acc,#f2b63c);color:var(--acc-ink,#221a05)}"+
  "#g3h .g3hStage{flex:1;min-height:0;display:flex;align-items:center;gap:6px}"+
  "#g3h .g3hPic{flex:1;min-width:0;height:100%;display:flex;align-items:center;justify-content:center;touch-action:pan-y}"+
  "#g3h .g3hPic img{max-width:100%;max-height:100%;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.12));user-select:none;-webkit-user-drag:none}"+
  "#g3h .g3hRules{width:100%;max-height:100%;overflow:auto;align-self:stretch;padding:4px 2px}"+
  "#g3h .g3hRules h2{margin:0 0 10px}#g3h .g3hRules p{margin:0 0 8px;font-size:15px;line-height:1.55}#g3h .g3hRules ul{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:15px;line-height:1.55}"+
  "#g3h .g3hArr{appearance:none;flex:none;width:44px;height:64px;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.12));background:rgba(255,255,255,.07);color:var(--ink,#eef2f6);font-size:30px;font-weight:700;cursor:pointer;line-height:1}"+
  "#g3h .g3hArr:disabled{opacity:.25;cursor:default}"+
  "#g3h h2{margin:0;font-size:17px}#g3h .g3hT{margin:0;font-size:14px;line-height:1.55;min-height:3.1em}#g3h b{color:var(--acc,#f2b63c)}"+
  "#g3h .g3hDots{display:flex;gap:7px;justify-content:center}#g3h .g3hDots button{appearance:none;width:9px;height:9px;padding:0;border-radius:50%;border:0;background:rgba(255,255,255,.25);cursor:pointer}#g3h .g3hDots button.on{background:var(--acc,#f2b63c)}"+
  "#g3h .g3hFoot{display:flex;gap:8px}#g3h .g3hFoot .btn{flex:1;min-height:44px}"+
  "@media (max-width:600px){#g3h{padding:0}#g3h .g3hBox{border-radius:0;height:100%;gap:6px;padding:8px 8px calc(8px + env(safe-area-inset-bottom))}#g3h .g3hStage{position:relative}#g3h .g3hArr{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:36px;height:56px;font-size:26px;background:rgba(10,14,19,.72)}#g3h .g3hArr[data-d='-1']{left:0}#g3h .g3hArr[data-d='1']{right:0}#g3h .g3hArr:disabled{opacity:0}#g3h.rp .g3hArr{display:none}#g3h .g3hTop .t{font-size:14px}#g3h h2{font-size:16px}#g3h .g3hT{font-size:13.5px;min-height:0}#g3h .g3hFoot .btn{min-height:42px}}";
  document.head.appendChild(s);
}
function li(a){return "<ul>"+a.map(function(x){return "<li>"+x+"</li>";}).join("")+"</ul>";}
/* 장 목록: 그림 설명 장들 + 마지막 규칙 장 */
function pages(){
  var P=(data.pages||[]).map(function(p,i){
    var img=p.img?(typeof p.img==="string"?p.img:p.img[dev]):"../assets/"+cfg.game+"/how/"+(dev==="mobile"?"m":"pc")+"-"+(i+1)+".webp?v="+(data.v||"1");
    return {img:img,h:p.h,t:(dev==="mobile"?p.m:p.pc)||p.t||""};
  });
  if(!P.length) P.push({h:"조작 방법",rules:"<p>"+data.goal+"</p>"+li(dev==="mobile"?data.mobile:data.pc)});
  P.push({h:"규칙",rules:"<p>"+data.goal+"</p>"+li(data.rules)});
  return P;
}
function build(){
  css();el=document.createElement("div");el.id="g3h";el.hidden=true;el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
  el.innerHTML='<div class="g3hBox"><div class="g3hTop"><b>HOW TO PLAY</b><span class="t">'+data.title+'</span><span class="g3hDev"><button data-dev="mobile">모바일</button><button data-dev="pc">PC</button></span><span class="grow"></span><span class="g3hNo" id="g3hNo"></span><button class="btn sm ghost" data-x>닫기</button></div>'+
    '<div class="g3hStage"><button class="g3hArr" data-d="-1" aria-label="이전">‹</button><div class="g3hPic" id="g3hPic"></div><button class="g3hArr" data-d="1" aria-label="다음">›</button></div>'+
    '<h2 id="g3hH"></h2><p class="g3hT" id="g3hT"></p><div class="g3hDots" id="g3hDots"></div>'+
    '<div class="g3hFoot"><button class="btn" data-d="-1">이전</button><button class="btn pri" data-d="1" id="g3hNext">다음</button></div></div>';
  document.body.appendChild(el);
  el.addEventListener("click",function(e){
    if(e.target===el||e.target.closest("[data-x]")){close();return;}
    var d=e.target.closest("[data-dev]");if(d){dev=d.dataset.dev;PAGES=pages();go(Math.min(pg,PAGES.length-1));return;}
    var b=e.target.closest("[data-d]");if(b){if(!b.disabled)go(pg+(+b.dataset.d));return;}
    var t=e.target.closest("[data-i]");if(t)go(+t.dataset.i);
  });
  var pic=$("g3hPic");
  pic.addEventListener("pointerdown",function(e){x0=e.clientX;});
  pic.addEventListener("pointerup",function(e){if(x0==null)return;var dx=e.clientX-x0;x0=null;if(Math.abs(dx)>40)go(pg+(dx<0?1:-1));});
  window.addEventListener("keydown",function(e){if(!el||el.hidden)return;
    if(e.key==="Escape"){e.stopPropagation();e.preventDefault();close();}
    else if(e.key==="ArrowRight"){e.stopPropagation();e.preventDefault();go(pg+1);}
    else if(e.key==="ArrowLeft"){e.stopPropagation();e.preventDefault();go(pg-1);}
    else if(e.key===" "||e.key==="Enter"){e.stopPropagation();}
  },true);
}
function go(n){
  if(n>=PAGES.length){close();return;}pg=Math.max(0,n);var p=PAGES[pg];
  var pic=$("g3hPic");
  if(p.rules){pic.innerHTML='<div class="g3hRules"><h2>'+p.h+'</h2>'+p.rules+'</div>';}
  else{pic.innerHTML='<img alt="" draggable="false">';pic.firstChild.src=p.img;pic.firstChild.alt=p.h;}
  el.classList.toggle("rp",!!p.rules);$("g3hH").textContent=p.h;$("g3hH").hidden=!!p.rules;$("g3hT").innerHTML=p.rules?"":p.t;$("g3hT").hidden=!!p.rules;
  $("g3hNo").textContent=(pg+1)+" / "+PAGES.length;
  $("g3hNext").textContent=pg===PAGES.length-1?"다 봤어요":"다음";
  el.querySelectorAll("[data-d='-1']").forEach(function(b){b.disabled=!pg;});
  el.querySelector(".g3hArr[data-d='1']").disabled=pg>=PAGES.length-1;
  el.querySelectorAll(".g3hDev button").forEach(function(b){b.classList.toggle("on",b.dataset.dev===dev);});
  $("g3hDots").innerHTML=PAGES.map(function(q,k){return '<button data-i="'+k+'" class="'+(k===pg?"on":"")+'" aria-label="'+(k+1)+'번째"></button>';}).join("");
  var nx=PAGES[pg+1];if(nx&&nx.img){var im=new Image();im.src=nx.img;}
}
function open(){if(!data)return;if(!el)build();dev=isTouch()?"mobile":"pc";PAGES=pages();el.hidden=false;go(0);try{localStorage.setItem("g3how-"+cfg.game,"1");}catch(_){}var b=$("g3hNext");if(b)b.focus({preventScroll:true});}
function close(){if(el)el.hidden=true;}
function mk(kind){
  var b=document.createElement("button");b.type="button";b.className="g3hBtn "+kind;b.setAttribute("aria-label","HOW TO PLAY 게임 방법");
  b.innerHTML=kind==="big"?'<i>?</i>HOW TO PLAY <small>게임 방법 · 조작법</small>':'<i>?</i><span>HOW TO PLAY</span>';
  b.addEventListener("click",open);return b;
}
function mount(){
  css();
  /* 첫 화면: 소개 글 바로 아래 */
  var hp=document.querySelector("#home .panel");
  if(hp&&!hp.querySelector(".g3hBtn")){var sub=hp.querySelector(".sub"),b=mk("big");if(sub&&sub.parentNode===hp)sub.insertAdjacentElement("afterend",b);else hp.insertBefore(b,hp.children[1]||null);}
  /* 대기실 */
  var rp=document.querySelector("#room .panel");
  if(rp&&!rp.querySelector(".g3hBtn")){var h=rp.querySelector("h1"),c=mk("mid");if(h)h.insertAdjacentElement("afterend",c);else rp.insertBefore(c,rp.firstChild);}
  /* 게임 중 위쪽 줄: 나가기 왼쪽 묶음의 맨 앞 */
  var bar=document.querySelector("#hud .bar");
  if(bar&&!bar.querySelector(".g3hBtn")){var hb=mk("hud"),old=$("bHow");
    if(old){old.replaceWith(hb);}else{var snd=$("bSnd");bar.insertBefore(hb,snd&&snd.parentNode===bar?snd:null);}}
}
/* 게임 화면에서 오른쪽 클릭(길게 누르기) 때 브라우저 메뉴(뒤로·새로고침 등)가 뜨지 않게 막습니다. 글 입력칸과 링크는 그대로 둡니다. */
document.addEventListener("contextmenu",function(e){
  var t=e.target;if(t&&t.closest&&t.closest("input,textarea,select,[contenteditable],a[href]"))return;
  e.preventDefault();
});
window.G3HOW={
  DATA:D,open:open,close:close,isOpen:function(){return !!el&&!el.hidden;},
  init:function(c){
    cfg=c||{};data=D[cfg.game];if(!data)return;
    var go=function(){
      mount();
      var seen=null;try{seen=localStorage.getItem("g3how-"+cfg.game);}catch(_){}
      if(!seen&&!cfg.noAuto&&!/[?&](nohow|shot)\b/.test(location.search)){
        /* 미리보기 잠금 화면이 걷히고, 첫 화면이 보이고, 다른 창이 없을 때 한 번 */
        var n=0,iv=setInterval(function(){
          if(++n>60){clearInterval(iv);return;}
          if(window.G3PVLOCK)return;
          var h=$("home"),m=$("modal");if(!h||h.hidden){clearInterval(iv);return;}
          if((m&&!m.hidden)||(window.G3TUT&&G3TUT.isOpen()))return;
          clearInterval(iv);open();
        },500);
      }
    };
    /* 단추는 바로 붙임(첫 화면이 그려진 뒤 늦게 끼어들어 화면이 커지지 않게). 자동으로 여는 것은 다 읽은 뒤 */
    try{mount();}catch(_){}
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();
  }
};
})();
