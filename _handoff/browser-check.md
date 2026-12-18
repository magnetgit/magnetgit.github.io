# 실제 브라우저 화면 점검 (2026-12-18)

## 한 것
- 클라우드 컨테이너의 Chromium(소리 끔, swiftshader 로 3D)으로 저장소를 로컬 서버에 띄우고 three·cannon-es 는 npm 사본으로 돌려서 점검. 도구: `_ops/skill/lounge-tools/sweep.js`.
- 대상: 라운지 첫 화면 + 정식 3D 게임 20개(yacht onecard darts bowling golf pool carom ludo yut hockey tabletennis freecell spider alkkagi omok curling mines quiz blackjack holdem), `?nodb` 혼자 하기.
- 크기: PC 1280×800, 휴대폰 390×664 세로, 844×390 가로. 첫 화면·혼자 하기 시작 화면 스크린숏, JS 오류·404·화면 밖 넘침·단추 겹침 자동 검사.
- 결과: 모든 게임이 오류 없이 시작됨. 첫 화면 패널은 가로 화면에서 스크롤로 다 보임. 업데이트 내역 창(라운지·게임 안) 세 크기 모두 정상.

## 고친 것 (정식·미리보기 같이)
- 요트(가로 휴대폰): 왼쪽 위 게임 이름(#hMode)이 폭 0 으로 줄어 한 글자씩 세로로 쪼개짐 → 한 줄 말줄임(오목과 같은 규칙). 가로 화면에서는 단추에 자리를 내주고 숨겨짐.
- 퀴즈쇼(가로 휴대폰): 문제 카드(#qcard)가 세로 flex 안에서 14px 로 눌려 문제 글이 안 보임 → `#stage>*{flex-shrink:0}`, 남는 것은 #stage 스크롤.

## 남은 일 / 확인 못 한 것
- 로그인 상태(zz 시험 계정), 실제 두 기기·여러 창 실시간 대전, 친구 초대·빠른 매칭: 이 클라우드는 supabase.co·github.io 에 못 닿아 못 함 → 사용자 PC 대화나 공개 주소에서.
- 실제 휴대폰 손맛·소리·발열, 실제 GPU FPS(swiftshader 라 숫자 의미 없음).
- 스파이더 PC 대기실: 시작을 누르면 '봇이 둘 판을 고르는 중…' 알림이 시작 단추 위에 잠깐 겹침(동작에는 문제 없음, 그대로 둠).

## 2026-12-18 둘째: 없는 방 코드 기다림
- `g3kit/net.js` Room._hello: 인사 4번(약 3.6초) 뒤에도 방 상태가 없고 접속 명단(presence)에 나 말고 아무도 없으면 바로 "방을 찾지 못했습니다". 누가 있으면 예전처럼 12번까지. 두 판 같은 파일, ?v `1218-nofind(-live)`.
- 시험(`?net=bc` 두 창): ludo·mines·omok 없는 방 4.9~5.0초에 알림, 진짜 방은 0.1~0.9초에 들어가고 6초 뒤에도 오류 없음. 실제 Supabase 실시간(rt) 모드는 이 클라우드에서 못 봄 → 사용자 PC 온라인 점검 대화에서 함께 볼 것.
