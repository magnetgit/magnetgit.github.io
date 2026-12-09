/* 새 3D 게임들이 함께 쓰는 "HOW TO PLAY" 버튼과 게임 방법 창.
   쓰는 법: <script src="../g3kit/how.js"></script> 뒤에 G3HOW.init({game:"darts"})
   - 첫 화면(#home), 대기실(#room), 게임 중 위쪽 줄(#hud .bar)에 "? HOW TO PLAY" 버튼을 붙입니다.
     게임 중 줄에 이미 #bHow 가 있으면(요트·원카드) 그 버튼을 이 창으로 바꿉니다.
   - 터치 기기(휴대폰·태블릿)면 모바일 조작을, 마우스가 있는 컴퓨터면 PC 조작을 저절로 보여 줍니다.
   - 처음 들어온 사람에게는 첫 화면에서 한 번 저절로 열립니다.
   - slides:"버튼 id" 를 주면 "그림으로 보기" 단추가 그 버튼(그림 넘겨 보기)을 누릅니다.
   번쩍이는 효과는 없습니다. */
(function(){
"use strict";
var D={
darts:{title:"다트",goal:"모두가 각자 자기 과녁에 <b>동시에</b> 던져요. 한 차례에 다트 3발.",
  rules:["<b>카운트업</b>: 8번의 차례(24발) 동안 점수를 더해 가장 높은 사람이 이겨요.",
    "<b>301 · 501</b>: 그 점수에서 맞힌 만큼 빼서 <b>정확히 0</b>을 만들어요. 남은 점수보다 많이 맞히면 그 차례는 무효예요.",
    "바깥 좁은 링은 <b>2배</b>, 안쪽 좁은 링은 <b>3배</b>, 한가운데 작은 원은 50점, 그 바로 바깥 원은 25점이에요.",
    "차례마다 30초가 있어요."],
  mobile:["과녁을 <b>손가락으로 누른 채</b> 움직여 겨눠요. 오래 누르고 있을수록 조준 원이 덜 흔들려요.",
    "겨눈 곳에서 <b>손을 떼면</b> 아래에 힘 게이지가 나와요.",
    "바늘이 <b>가운데</b> 왔을 때 화면을 <b>한 번 더 톡</b> 누르면 날아가요. 가운데서 멀수록 빗나가요."],
  pc:["과녁 위에서 <b>마우스 왼쪽 버튼을 누른 채</b> 움직여 겨눠요. 오래 누르고 있을수록 덜 흔들려요.",
    "겨눈 곳에서 <b>버튼을 떼면</b> 아래에 힘 게이지가 나와요.",
    "바늘이 <b>가운데</b> 왔을 때 <b>한 번 더 클릭</b>하면 날아가요."]},
bowling:{title:"볼링",goal:"모두가 각자 자기 레인에서 <b>동시에</b> 쳐요. 10프레임 점수가 가장 높으면 이겨요.",
  rules:["한 프레임에 2번 굴려요. 한 번에 다 쓰러뜨리면 <b>스트라이크</b>(다음 두 번 점수를 더 받아요), 두 번에 다 쓰러뜨리면 <b>스페어</b>(다음 한 번을 더 받아요).",
    "10프레임에서 스트라이크·스페어를 하면 한 번 더 굴려요.",
    "대기실에서 내 공 2개(무게)를 골라 두고, 굴리기 전에 화면의 공 단추로 바꿀 수 있어요.",
    "<b>팀전</b>은 팀마다 레인 하나, 팀원이 프레임마다 번갈아 쳐요. 차례마다 40초가 있어요."],
  mobile:["공을 <b>옆으로 끌면</b> 서는 자리가 바뀌어요.",
    "화면을 <b>위로 휙 튕기면</b> 굴러가요. 빨리 튕길수록 빠르고, 비스듬히 튕기면 그 방향으로 가요.",
    "<b>커브공</b>: 활처럼 <b>휘게 끌면서</b> 튕겨요. 왼쪽으로 불룩하게 끌면 왼쪽으로 나갔다가 오른쪽으로 휘어 들어와요. 앞으로 <b>길게</b> 끌수록 회전이 더 걸려요."],
  pc:["공을 <b>마우스로 누른 채 옆으로 끌면</b> 서는 자리가 바뀌어요.",
    "마우스를 누른 채 <b>위로 휙 올리고 떼면</b> 굴러가요. 빨리 올릴수록 빠르고, 비스듬히 올리면 그 방향으로 가요.",
    "<b>커브공</b>: 마우스를 누른 채 활처럼 <b>휘게 움직이면서</b> 위로 던져요. 왼쪽으로 불룩하게 움직이면 왼쪽으로 나갔다가 오른쪽으로 휘어 들어와요. 앞으로 <b>길게</b> 움직일수록 회전이 더 걸려요."]},
pool:{title:"포켓볼",goal:"차례대로 흰 공을 쳐서 공을 구멍에 넣어요. <b>8볼</b>과 <b>9볼</b>이 있어요.",
  rules:["<b>8볼</b>: 민무늬(1~7)와 줄무늬(9~15) 중 먼저 넣은 쪽이 내 공. 내 공을 다 넣고 <b>8번</b>을 넣으면 이겨요. 셋 이상이면 두 팀으로 나눠요.",
    "<b>9볼</b>: 남은 공 중 <b>가장 작은 번호</b>를 먼저 맞혀야 해요. <b>9번</b>을 넣는 사람이 이겨요.",
    "공을 넣으면 한 번 더 쳐요. <b>파울</b>(흰 공이 빠짐, 아무 공도 못 맞힘, 틀린 공을 먼저 맞힘, 쿠션에 닿은 공 없음)이면 상대가 흰 공을 <b>원하는 곳에 놓고</b> 쳐요.",
    "차례마다 45초가 있어요."],
  mobile:["당구대를 <b>손가락으로 끌어</b> 큐를 돌리거나, 겨눌 곳을 <b>톡</b> 눌러요. 아래 <b>◀ ▶</b>는 조금씩 돌리기예요(누르고 있으면 빨라져요).",
    "오른쪽 <b>당겨서 치기</b> 막대를 <b>아래로 끌었다 놓으면</b> 쳐요. 많이 당길수록 세게 쳐요.",
    "가운데 동그란 단추로 흰 공의 <b>칠 곳</b>(밀어 치기·끌어 치기·회전)을, <b>큐 시점 / 위에서</b>로 보는 방향을 바꿔요.",
    "흰 공을 놓을 수 있을 때는 흰 공을 <b>끌어서</b> 옮겨요."],
  pc:["당구대를 <b>마우스로 끌어</b> 큐를 돌리거나, 겨눌 곳을 <b>클릭</b>해요. 키보드 <b>← →</b>로 조금씩 돌리고, <b>Shift</b>를 같이 누르면 아주 조금씩 돌아요.",
    "오른쪽 <b>당겨서 치기</b> 막대를 <b>마우스로 아래로 끌었다 놓으면</b> 쳐요. 많이 당길수록 세게 쳐요.",
    "가운데 동그란 단추로 흰 공의 <b>칠 곳</b>(밀어 치기·끌어 치기·회전)을, <b>큐 시점 / 위에서</b>로 보는 방향을 바꿔요.",
    "흰 공을 놓을 수 있을 때는 흰 공을 <b>끌어서</b> 옮겨요."]},
golf:{title:"골프",goal:"모두가 같은 홀을 <b>동시에</b> 쳐요. 가장 <b>적게 친</b> 사람이 이겨요.",
  rules:["물이나 코스 밖으로 가면 <b>벌타 1</b>을 받고 다시 쳐요. 한 홀은 기준 타수+4 에서 그만 쳐요.",
    "화면에 보이는 <b>바람</b> 화살표의 방향과 세기를 보고 치세요. 공이 놓인 땅(페어웨이·러프·벙커)에 따라 덜 날아가요.",
    "<b>공 날리기</b> 모드: 공과 홀이 커지고, 멈춰 있는 남의 공을 맞히면 날려 버려요(기록은 남지 않아요).",
    "차례마다 40초가 있어요."],
  mobile:["화면을 <b>옆으로 끌면</b> 치는 방향이 바뀌어요.",
    "화면을 <b>아래로 당겼다 놓으면</b> 쳐요. 당긴 길이가 세기예요.",
    "놓는 순간 <b>바늘이 가운데</b>면 똑바로 가요. 벗어나면 휘어요.",
    "아래 <b>◀ ▶</b>로 채(클럽)를 바꿔요. 홀 가까이 가면 퍼터가 나와요."],
  pc:["마우스를 <b>누른 채 옆으로 끌면</b> 치는 방향이 바뀌어요. 키보드 <b>← →</b>로도 돌려요.",
    "마우스를 <b>누른 채 아래로 당겼다 떼면</b> 쳐요. 당긴 길이가 세기예요.",
    "떼는 순간 <b>바늘이 가운데</b>면 똑바로 가요.",
    "키보드 <b>↑ ↓</b> 또는 아래 <b>◀ ▶</b>로 채(클럽)를 바꿔요."]},
ludo:{title:"루도",goal:"주사위를 굴려 내 말 4개를 한 바퀴 돌리고, 내 색 <b>도착 칸</b>에 먼저 다 넣으면 이겨요. 2~4명.",
  rules:["집에 있는 말은 <b>6</b>이 나와야 꺼낼 수 있어요. <b>6이 나오면 한 번 더</b> 굴려요.",
    "상대 말이 있는 칸에 멈추면 그 말을 <b>집으로 돌려보내요</b>. 출발 칸에서도 잡혀요. 안전한 곳은 내 색 도착 칸뿐이에요.",
    "내 말끼리는 한 칸에 <b>겹칠 수 없어요</b>. 도착 칸을 넘는 수로는 못 가요.",
    "건너뛰기, 말 꺼내기, 끝나는 조건은 대기실에서 방장이 골라요. 차례마다 20초, 시간이 지나면 저절로 둬요."],
  mobile:["아래 <b>주사위 굴리기</b>를 눌러요.",
    "움직일 수 있는 말이 <b>밝게</b> 표시돼요. 옮길 말을 <b>톡</b> 누르세요. <b>빨간 테두리</b> 말은 상대를 잡을 수 있어요. 움직일 말이 하나뿐이면 저절로 움직여요."],
  pc:["아래 <b>주사위 굴리기</b>를 클릭하거나 <b>스페이스바</b>를 눌러요.",
    "움직일 수 있는 말이 <b>밝게</b> 표시돼요. 옮길 말을 <b>클릭</b>하세요. <b>빨간 테두리</b> 말은 상대를 잡을 수 있어요. 움직일 말이 하나뿐이면 저절로 움직여요."]},
yacht:{title:"요트 다이스",goal:"주사위 5개로 족보를 만들어 <b>12칸</b>을 채워요. 총점이 가장 높으면 이겨요. 모두 <b>동시에</b> 굴려요.",
  rules:["한 차례에 <b>최대 3번</b> 굴려요. 두 번째부터는 남길 주사위를 고정하고 나머지만 다시 굴려요.",
    "차례마다 12칸 중 <b>한 칸</b>을 골라 점수를 적어요. 맞지 않는 칸에 적으면 0점이에요.",
    "Aces~Sixes 합이 <b>63점 이상이면 +35</b>. S.Straight 15점, L.Straight 30점, Yacht 50점. 자세한 표는 첫 화면 <b>점수 규칙</b>에서 봐요."],
  mobile:["<b>흔들기</b>(또는 나무 컵)를 누르면 컵을 흔들고, <b>던지기</b>를 누르면 쏟아요. <b>취소</b>하면 횟수를 쓰지 않아요.",
    "남길 <b>주사위를 톡</b> 누르면 판 아래 칸에 고정돼요. 다시 누르면 풀려요.",
    "점수표에서 적을 칸을 눌러요. 위쪽 이름표를 누르면 다른 사람 판이 보여요."],
  pc:["<b>스페이스바</b>(또는 흔들기 클릭)로 흔들고, 한 번 더 누르면 던져요. <b>Esc</b>로 흔들기를 취소해요(횟수를 쓰지 않아요).",
    "숫자 <b>1~5</b> 키나 주사위 <b>클릭</b>으로 고정하고 풀어요.",
    "점수표에서 적을 칸을 클릭해요. 위쪽 이름표를 클릭하면 다른 사람 판이 보여요."]},
onecard:{title:"원카드",goal:"손에 든 카드를 <b>먼저 다 내면</b> 이겨요. 2~8명.",
  rules:["맨 위 카드와 <b>무늬나 숫자가 같은</b> 카드를 한 장 내요. 조커는 언제든 낼 수 있어요. 낼 카드가 없으면 한 장 가져와요.",
    "공격: 2는 2장, A는 3장, ♠A·흑백 조커 5장, 컬러 조커 7장. 더 센 공격 카드로 받아치거나, 같은 무늬 3으로 2 공격을 막아요.",
    "J 건너뛰기, Q 방향 바꾸기, K 한 번 더, 7 무늬 바꾸기.",
    "카드가 2장일 때 내기 전에 <b>[라스트 카드!]</b>를 눌러야 해요. 안 누르면 다른 사람이 <b>[잡기!]</b>로 2장을 먹일 수 있어요. 20장 이상이면 파산."],
  mobile:["낼 수 있는 카드가 <b>밝게 위로</b> 올라와요. 카드를 <b>톡</b> 누르고, 한 번 더 누르거나 <b>[내기]</b>를 누르면 내요.",
    "낼 카드가 없으면 <b>[한 장 가져오기]</b>, 공격을 받았는데 막을 수 없으면 <b>[n장 먹기]</b>를 눌러요."],
  pc:["낼 수 있는 카드가 <b>밝게 위로</b> 올라와요. 카드를 <b>클릭</b>하고, 한 번 더 클릭하거나 <b>Enter</b>(또는 [내기])로 내요.",
    "낼 카드가 없으면 <b>[한 장 가져오기]</b>, 공격을 막을 수 없으면 <b>[n장 먹기]</b>를 클릭해요."]}
};
var cfg=null,data=null,el=null,dev="pc";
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
  "@media (max-width:430px){.g3hBtn.hud{font-size:10px;letter-spacing:.2px;padding:3px 8px 3px 4px;gap:4px;line-height:1.05}.g3hBtn.hud span{display:block;width:47px;white-space:normal;text-align:left}}@media (max-width:359px){.g3hBtn.hud span{display:none}.g3hBtn.hud{padding:5px 8px;gap:0}.g3hBtn.hud:after{content:'HOW';margin-left:4px}}"+
  "#g3h{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(6,9,13,.74)}"+
  "#g3h .g3hBox{width:min(560px,100%);max-height:100%;overflow:auto;background:var(--panel,#16202a);border:1px solid var(--line,rgba(255,255,255,.12));border-radius:16px;padding:16px 18px 14px;display:flex;flex-direction:column;gap:8px;color:var(--ink,#eef2f6)}"+
  "#g3h .g3hTop{display:flex;align-items:center;gap:8px}#g3h .g3hTop b{font-size:13px;letter-spacing:1.2px;color:var(--acc,#f2b63c)}#g3h .g3hTop .grow{flex:1}"+
  "#g3h h1{font-size:21px;margin:0}#g3h h2{font-size:14px;margin:8px 0 0;color:var(--dim,#9aa7b4);font-weight:700;display:flex;align-items:center;gap:8px;flex-wrap:wrap}"+
  "#g3h p{margin:0;font-size:14px;line-height:1.55}#g3h ul{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;font-size:14px;line-height:1.55}"+
  "#g3h b{color:var(--ink,#eef2f6)}#g3h .g3hCtl{background:rgba(242,182,60,.08);border:1px solid rgba(242,182,60,.35);border-radius:12px;padding:10px 12px 10px 4px}"+
  "#g3h .g3hDev{display:inline-flex;border:1px solid var(--line,rgba(255,255,255,.12));border-radius:999px;overflow:hidden;font-weight:600}"+
  "#g3h .g3hDev button{appearance:none;border:0;background:transparent;color:var(--dim,#9aa7b4);font:inherit;font-size:12px;padding:4px 10px;cursor:pointer}"+
  "#g3h .g3hDev button.on{background:var(--acc,#f2b63c);color:var(--acc-ink,#221a05)}"+
  "#g3h .g3hNote{font-size:12px;color:var(--dim,#9aa7b4)}"+
  "#g3h .g3hFoot{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}#g3h .g3hFoot .btn{flex:1}";
  document.head.appendChild(s);
}
function li(a){return "<ul>"+a.map(function(x){return "<li>"+x+"</li>";}).join("")+"</ul>";}
function paintCtl(){
  var n=$("g3hCtlNote"),c=$("g3hCtlList");if(!c)return;
  c.innerHTML=li(dev==="mobile"?data.mobile:data.pc);
  el.querySelectorAll(".g3hDev button").forEach(function(b){b.classList.toggle("on",b.dataset.dev===dev);});
  n.textContent=dev===(isTouch()?"mobile":"pc")?"지금 쓰는 기기에 맞춰 골랐어요.":"다른 기기 조작을 보고 있어요.";
}
function build(){
  css();el=document.createElement("div");el.id="g3h";el.hidden=true;el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
  el.innerHTML='<div class="g3hBox"><div class="g3hTop"><b>HOW TO PLAY</b><span class="grow"></span><button class="btn sm ghost" data-x>닫기</button></div>'+
    '<h1>'+data.title+' 게임 방법</h1><p>'+data.goal+'</p>'+
    '<h2>조작 방법 <span class="g3hDev"><button data-dev="mobile">모바일</button><button data-dev="pc">PC</button></span></h2>'+
    '<div class="g3hCtl"><div id="g3hCtlList"></div></div><p id="g3hCtlNote" class="g3hNote"></p>'+
    '<h2>규칙</h2>'+li(data.rules)+
    '<div class="g3hFoot">'+(cfg.slides?'<button class="btn" data-pic>그림으로 보기</button>':'')+'<button class="btn pri" data-x>알겠어요</button></div></div>';
  document.body.appendChild(el);
  el.addEventListener("click",function(e){
    if(e.target===el||e.target.closest("[data-x]")){close();return;}
    var d=e.target.closest("[data-dev]");if(d){dev=d.dataset.dev;paintCtl();return;}
    if(e.target.closest("[data-pic]")){close();var b=$(cfg.slides);if(b)b.click();}
  });
  window.addEventListener("keydown",function(e){if(el&&!el.hidden&&e.key==="Escape"){e.stopPropagation();close();}},true);
}
function open(){if(!data)return;if(!el)build();dev=isTouch()?"mobile":"pc";paintCtl();el.hidden=false;try{localStorage.setItem("g3how-"+cfg.game,"1");}catch(_){}var b=el.querySelector(".g3hFoot .pri");if(b)b.focus({preventScroll:true});}
function close(){if(el)el.hidden=true;}
function mk(kind){
  var b=document.createElement("button");b.type="button";b.className="g3hBtn "+kind;b.setAttribute("aria-label","HOW TO PLAY 게임 방법");
  b.innerHTML=kind==="big"?'<i>?</i>HOW TO PLAY <small>게임 방법 · 조작법</small>':'<i>?</i><span>HOW TO PLAY</span>';
  b.addEventListener("click",open);return b;
}
function mount(){
  /* 첫 화면: 소개 글 바로 아래 */
  var hp=document.querySelector("#home .panel");
  if(hp&&!hp.querySelector(".g3hBtn")){var sub=hp.querySelector(".sub"),b=mk("big");if(sub&&sub.parentNode===hp)sub.insertAdjacentElement("afterend",b);else hp.insertBefore(b,hp.children[1]||null);}
  /* 루도의 예전 "규칙 보기"는 이 창이 대신합니다 */
  if(cfg.game==="ludo"){var r=$("bRule");if(r)r.hidden=true;}
  /* 대기실 */
  var rp=document.querySelector("#room .panel");
  if(rp&&!rp.querySelector(".g3hBtn")){var h=rp.querySelector("h1"),c=mk("mid");if(h)h.insertAdjacentElement("afterend",c);else rp.insertBefore(c,rp.firstChild);}
  /* 게임 중 위쪽 줄 */
  var bar=document.querySelector("#hud .bar");
  if(bar&&!bar.querySelector(".g3hBtn")){var hb=mk("hud"),old=$("bHow");
    if(old){old.replaceWith(hb);}else{var snd=$("bSnd");bar.insertBefore(hb,snd&&snd.parentNode===bar?snd:null);}}
}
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
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();
  }
};
})();
