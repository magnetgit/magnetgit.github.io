---
name: lounge-new-3d-game
description: 게임 라운지(magnetgit.github.io)에 새 3D 웹게임을 아이디어 하나로, 공통 틀은 고정하고 게임 부분만 갈아끼워 만들 때 사용(화면 규격·상점·업적·BGM·카드·HOW TO PLAY·점검 포함).
---

# 게임 라운지 새 3D 게임 만들기

사용자가 게임 아이디어를 주면, 이미 있는 3D 게임 20여 종(요트·원카드·다트·볼링·골프·포켓볼·루도·윷놀이·3구4구·에어하키·탁구·프리셀·스파이더·오목·컬링·알까기·지뢰찾기·퀴즈쇼 등)과 **같은 공통 틀과 화면 규격** 위에서 **게임 부분만 갈아끼워** 새 게임을 만든다. 최적화·버그 점검·수정, HOW TO PLAY 그림 만들기는 요청이 없어도 **항상** 한다.

저장소의 `CLAUDE.md`(작업 규칙·반복 지시 모음)와 `_ops/새게임-체크리스트.md`(이 스킬 뒤에 생긴 공통 부품까지 넣은 최신 체크리스트)를 함께 따른다. **둘과 이 스킬이 다르면 저장소 파일이 맞다.**

## ★ 제약사항 (가장 먼저, 반드시 지킴)

### A. 고정 — 고치지 않는 파일과 화면
| 대상 | 내용 |
|---|---|
| `g3kit/*` 전부 (루트·pv3) | 계정 줄·로그인·퀘스트·친구·난입/관전·채팅·이모티콘·TTS·공통 상점·칭호/닉네임 효과·HOW TO PLAY 창·코치 튜토리얼·소리 엔진·FPS/핑·그래픽 가속 대응·새 버전 알림·미리보기 잠금·결산·빠른 매칭(qmatch)·방 초대·업데이트 내역(news)·3D 테마 층(theme3d)·음량 조절바·카드 꾸미기(cardlook)·홈 화면 설치(pwa)·오류/의견 보내기(report)·라운지 첫 화면 줄(quick·lrank) |
| 첫 화면 틀 `index.html`, `lounge.css`, `pv3-…/home`, `pv3-…/lounge` | 카드 한 장 추가만 B 에서 허용 |
| 다른 게임 폴더·다른 게임 assets | 읽기만(본보기로 복사는 됨) |
| 화면 공통 규격(아래 1) | 첫 화면·방 목록·대기실·게임 중 위쪽 공통 줄·결과·상점·HOW TO PLAY 의 배치와 id |
| 서버의 기존 표·함수 | SQL 은 새로 더하는 것 위주, 바꾸는 것은 B 의 목록만 |
게임 CSS 로 공통 화면을 덮어써서 몰래 바꾸는 것도 금지.

### B. 등록 줄만 — 값 한 항목 추가, 로직 변경 없음 (루트·pv3 똑같이, `?v=` 올림)
- `g3kit/acct.js`: `GN, URL_, GN2, G3G, MAXG, UGN, USEG` 에 새 게임 키 (판 시작 뒤 중간 참가가 되는 게임이면 `LATE` 도)
- `g3kit/how.js`: `D.xx={title,v,goal,pages,rules}`
- `g3kit/wrap.js`: `GN/GE/GBG`
- 첫 화면 카드 한 장, 모든 페이지 공유 meta 의 게임 목록 문구
- 업적 보상 칭호·닉네임 효과 CSS 를 `g3kit/deco.css`·`onecard/nk.css` 끝에 추가(기존 규칙은 손대지 않음)
- acct.js `RECG` 배열에 ["키","이름"] 한 줄(마이페이지 게임별 전적·통산 승; 서버 game_record 는 g3_results·g3_practice 에서 자동)
- SQL: `items_kind_check` 종류, `g3_practice_add` 게임 목록, `stat_bump2` 정규식, `wrap_g3` 게임 배열에 새 값, 세 표의 game 체크(`g3_seats`·`g3_results`·`g3_practice`)
- `g3kit/news.js` 의 `GAMES` 에 게임 키 한 줄 + 게임 페이지에 `news.js?v=…` 한 줄(_handoff/news.md)
- 영어 설정(필수, 사용자 규칙 2026-12-23): `g3kit/i18n.js` 의 `GAMES` 정규식에 게임 키, 새 사전 `g3kit/i18n/en-xx.js`(게임에서 보이는 한국어 글 전부 `"한국어":"영어"`), 게임 페이지 `<head>` 맨 앞에 `i18n.js?v=…` 한 줄(_handoff/i18n.md). 게임 코드는 한국어 그대로.
- 업적 보상 칭호 꾸밈: `g3kit/deco.js` 의 `ACH` 표에 줄 추가(_handoff/titles.md)
- 3D 테마가 판·공·카드를 가리면 `g3kit/theme3d.js` 의 `PROF` 표에 게임 줄 하나(_handoff/theme3d.md)
- 새 최상위 폴더면 루트·pv3 `sw.js` 의 `DIRS` 에 이름 하나(_handoff/pwa.md)
- 정식 공개 때: 루트·pv3 `news.json` 맨 위에 같은 줄, 루트 모든 페이지 og:description 게임 목록에 이어 붙이고 종 수 올림

### C. 갈아끼우는 것 — 자유롭게 만드는 파일
`xx/engine.js`(규칙·봇), `xx/view.js`(3D 장면·조작), `xx/game.js`(ludo 뼈대 위 규칙 연결), `xx/bgm.js`(음악·효과음), `xx/xx.css`(색·배경·게임 전용 요소), `xx/index.html` 의 ★ 칸, `assets/xx/*`, 상점 품목·업적·보상 아이템 내용, 새 SQL 파일, `how/xx.js`(설명서 그림 스크립트).

### D. 자유 영역 — 게임 중 화면은 만드는 사람이 알아서
게임 중 화면(`#play`)의 **버튼 배치, 조작·플레이 방식, 게임 전용 표시(점수판·게이지·미니맵 등)** 는 게임에 맞게 자유롭게 정한다. 단 공통 요소와 겹치지 않을 것:
위쪽 공통 줄(`#hud .bar` 의 모드 표시·HOW TO PLAY·소리·나가기), 왼쪽 위 FPS·핑, 채팅 창·채팅 버튼, 관전 바(`#g3watch`), 계정 줄. 휴대폰 390px·PC 1280px 둘 다에서 손가락/마우스로 편하게 되게.

### E. 막히면 묻기
공통 틀이 새 게임에 안 맞으면(새 공통 버튼 자리, 공통 부품 기능 부족, 규격 예외) 그 부분은 **멈추고 수한님께 먼저 묻는다.** 나머지 작업은 계속한다.

### F. 법·저작권 위험 감지와 회피 (만들기 전과 공개 전 두 번 확인)
아래에 걸리면 **바꿔서 피하고**, 피할 수 없거나 애매하면 그 부분을 멈추고 수한님께 확인한다. 보고에 "법·저작권 점검" 한 줄을 꼭 넣는다.
1. **기존 게임 복제 금지**: 상용·유명 게임의 이름, 캐릭터, 그림·아이콘, 음악·효과음, 레벨·맵·카드 구성, 고유 UI·외형, 고유 용어를 그대로 쓰거나 비슷하게 흉내 내지 않는다. 장르와 일반 규칙(체스·바둑·다트·볼링·트럼프 등 누구나 쓰는 놀이)은 괜찮다. 아이디어가 특정 게임 이름으로 오면 규칙만 빌려 이름·모양·세계관은 새로 짓는다.
2. **상표·브랜드 금지**: 게임 이름, 아이템 이름, 그림에 실제 회사·제품·스포츠 리그·팀·캐릭터 브랜드 이름과 로고를 쓰지 않는다. 새 게임 이름이 유명 상표와 같거나 헷갈릴 만하면 다른 이름으로(필요하면 특허정보 검색으로 확인).
3. **에셋 라이선스**: 그림·3D 모델·폰트·음원·효과음은 직접 만든 것(코드 생성, 니트로5 로컬 AI)이나 상업 이용·수정 가능한 라이선스(CC0, CC-BY+표기, MIT, Apache-2.0, OFL 폰트)만. 인터넷에서 찾은 그림·음악·폰트는 라이선스를 확인 못 하면 쓰지 않는다. 모든 외부 것은 `assets/xx/출처.md` 에 파일·출처 주소·만든 사람·라이선스를 적는다. AI 로 만들 때 실존 작가·게임·캐릭터 이름을 글귀에 넣지 않는다.
4. **실존 인물·단체 사칭 금지**: 실존 인물 이름·얼굴·목소리, 실제 회사·기관 이름을 캐릭터·봇·아이템으로 쓰지 않는다(봇 이름은 지어낸 이름).
5. **사행성 금지**: 포인트·아이템은 현금·현물·상품권으로 바꿀 수 없어야 하고, 돈을 걸거나 돈으로 포인트를 사는 기능, 현금성 경품, 확률형 뽑기 판매는 만들지 않는다. 카지노류 놀이는 포인트만 쓰는 놀이로 두고 "현금 가치 없음"을 화면에 적는다.
6. **개인정보 최소화**: 새로 모으는 개인정보가 없게 한다(이름·전화·이메일·위치·사진 등 새 입력칸 금지). 계정·별명·기록은 기존 공통 계정 기능만 쓴다. 채팅·별명은 공통 부품의 기존 거르기를 그대로 둔다.
7. **그 밖에 주의**: 청소년에게 부적절한 폭력·선정·혐오 표현, 실제 상표가 있는 스포츠 규칙서 문구 복사, 다른 사이트 코드 복사(라이선스 없는 것) 금지. 오픈소스 코드를 쓰면 라이선스 표기를 남긴다.

## 0. 먼저 할 일
1. 프로젝트 기록(memory)을 읽는다: 사용자 규칙, 최근 바뀐 공통 부품. 기록과 저장소가 다르면 저장소가 맞다.
   저장소 `CLAUDE.md`, `_ops/새게임-체크리스트.md`, 비슷한 게임의 `_handoff/<게임>.md` 도 읽는다. 다른 대화가 맡은 파일은 고치지 않고 그 인계 파일에 적는다. 새 게임도 `_handoff/xx.md` 를 만들어 지금 상태·남은 일·확인 못 한 것·맡은 대화를 적는다.
2. 저장소 `magnetgit/magnetgit.github.io` 최신 main. **본보기 = `ludo/`**(규격에 가장 맞고 작음). view/phys 만 조작이 비슷한 게임에서 참고: 물리·겨누기 `bowling/`·`pool/`·`golf/`, 조준+힘 `darts/`, 카드 `onecard/`, 주사위 `yacht/`.
3. 도구: 저장소 `_ops/skill/lounge-tools/`(가장 새것, `sweep.js` 포함) 또는 `/mnt/project-files/new-game-skill/lounge-tools/` 를 저장소 옆에 복사해 `npm install`(클라우드는 Playwright 브라우저가 있음: `CHROMIUM=/opt/pw-browsers/chromium-*/chrome-linux64/chrome`). PC 는 `setup.ps1`.
4. **F 법·저작권 점검 1차**: 아이디어·게임 이름·캐릭터·그림·음악 계획이 F 에 걸리는지 보고, 걸리면 바꾼 내용을 보고에 적는다.
5. 규칙이 애매하면 가장 흔한 규칙으로 시작하고 보고에 한 줄. 고를 만한 것은 방 옵션으로.

## 1. 화면 공통 규격 (★ 칸만 게임마다 다름)
뒤에는 게임의 3D 장면(`#cv`)이 깔리고, 앞판은 `g3kit/kit.css` 의 `.panel`. 게임은 색(`--acc`)·배경·3D 장면으로 분위기를 바꾼다(= "라운지 배경만 바꾸기").

**첫 화면·방 목록 `#home .panel`** (순서 고정)
1. `a.back` "← 게임 라운지"(크게) 2. `#acctBar` 3. `h1` 게임 이름 4. `p.sub` 한두 줄 소개 + 인원
5. HOW TO PLAY(how.js 가 넣음) 6. `.row.wrap`: `#bSnd0` 소리 · `#bRec` 순위·전적·업적 · `#bLook` 상점
7. `label.fld` 별명 `#nick` 8. ★ 첫 화면 옵션은 두지 않음. 혼자 하기 설정(봇 수준, 코치 판 등)은 `#bSolo` 를 누르면 뜨는 `#modal` "혼자 하기" 창에(`h2`+`.seg`, `#mSolo` 시작 · `#mClose` 닫기, 요트 game.js 본보기), 함께 하기 설정은 방 옵션으로
9. `#bSolo.btn.pri` 혼자 하기 (봇전) 10. (`#bQuick` 빠른 매칭: qmatch.js 가 `#bMake` 앞에 저절로 넣음) `#bMake.btn` 방 만들기 11. `.row`: `#code`(5자) + `#bJoin` 들어가기
12. `h2` "열려 있는 방" + `#rooms.rooms` (줄마다 방 코드·방장·인원·상태 + 들어가기/관전, 비면 "지금 열려 있는 방이 없습니다.")
13. (있으면) 예전 화면·다른 버전 링크는 패널 맨 아래 `p.dim` 한 줄

**대기실 `#room .panel`** (순서 고정)
`h1` "대기실" + `#rCode` → `#bCopy` 초대 링크 복사 → `#rPlayers.plist`(이름에 칭호·효과) → `#rHost`(방장만): `#bBot` + 봇 넣기 → ★ 게임 옵션(`h2` + `.seg` 단추 묶음, 여러 개 가능) → ★ 게임 전용 고르기(예: 내 공) → `#oPubL` "방 목록에 보이기"(항상 맨 아래) → `#oDesc` 고른 규칙 설명 → `#rInfo` → `#bStart.pri` 시작 → `#bLeave.ghost` 나가기. 손님은 옵션을 읽기 전용으로 봄. 오른쪽 아래 "친구 초대"(방장·대기실)와 음량 조절바는 공통 부품이 붙임.

**게임 중 `#play`**: 공통 줄 `header#hud .bar` = `#hMode`(모드·차례) · `.grow` · (게임 버튼) · `#bSnd` · `#bQuit` 나가기, HOW TO PLAY 는 how.js 가 붙임. 사람 칩 `#hChips`(이름은 `dnm()`). **그 밖은 D 자유 영역.** 차례 글·남은 시간은 꼭 보이게.

**결과 `#modal`**: `#mTitle` "결과 · 1등 이름" → `#mBody` 점수표(칭호·효과 이름) → `#mBtns`: 방장 `#mAgain` 한 판 더(pri) / 손님 "방장이 다시 시작하기를 기다리는 중" · `#mLeave` 나가기 · `#mClose` 판 보기. 새 업적·레벨 보상은 결과 뒤 `#msg` 로. 게임 중 점수표는 같은 모달에 `#mClose` 닫기만.

**상점 `#look`**: `.lkTop` = `b` "상점" · `#lkBal` 내 포인트 · `#lkBack` 돌아가기(그 앞 "칭호·닉네임은 공통 상점 →" 은 acct.js 가 붙임) → `.lkSheet`: `#lkTabs`(★ 꾸미기 종류 2~4개, `data-t`) → `#lkList` → `.lkFoot`: 누구에게 보이는지 한 줄 + (던져 보는 게임은 `#lkThrow`) + `#lkAct` 사기/장착. 사기는 두 번 누르기(confirm 금지). 고른 것을 3D 장면에 바로 보여 줌. 칭호·닉네임 효과는 게임 상점에서 팔지 않음.

**HOW TO PLAY**: how.js 창 그대로. 장 순서 = 목표 → 조작(장마다 하나) → 마지막 장 규칙. 터치=모바일 그림, 마우스=PC 그림(키 포함). 첫 방문 때 한 번 저절로 열림.

**모든 화면**: 계정 줄·친구·채팅 보임, 오른쪽 클릭 메뉴 막힘(입력칸 제외, how.js), 번쩍이는 효과 없음, 390px 에서 글자 잘림 없음.

## 1-1. 공통 기능 전체 목록 (새 게임에 전부 있어야 함, 빠지면 공개 금지)
지금까지 7종에 공통으로 넣은 것. 대부분 g3kit 이 저절로 해 주고, 게임은 "어떻게 생기는지" 칸만 지키면 된다.
| 기능 | 어떻게 생기는지 |
|---|---|
| 크게 보이는 "← 게임 라운지" 버튼 | index.html `a.back` (kit.css) |
| 계정 줄: 로그인·퀘스트(남은 수 점)·친구·마이페이지(게임별 판·승·승률, 별명 바꾸기)·공통 상점·순위, 관리자 통계·결산 | acct.js 자동 (`#acctBar` + init) |
| 친구 목록: 이름 첫 줄·상태 둘째 줄, 친구 요청 알림, 별명(메모), 난입하기/관전하기(못 누르면 이유) | acct.js 자동 + `GN2/G3G/URL_/MAXG` 등록, 중간 참가 되는 게임만 acct.js `LATE` 등록 |
| 서버 채팅 ↔ 방 채팅, 이모티콘, 채팅 읽어주기(TTS) | chat.js·stickers.js 자동, game.js `G3CHAT.setRoom` |
| 모든 이름에 칭호·닉네임 효과(계정 줄·칩·차례·결과·순위·친구·채팅·대기실) | deco.js + game.js `dnm/rkn/dprep` |
| 별명 칸 도우미(잠긴 이유, 빈 칸 강조, 계정 별명 손님 사용 막기) | nick.js 자동 + `#nick` |
| 공개 방 관전(방 목록 "관전", 친구 목록, 대기 중에도), 관전 띠 "같이 하기" | net.js + ludo game.js 방식 |
| 방 참가 인사 재전송, 방장 새로고침해도 판 이어짐, 새로고침 복귀(`#코드`+cid) | net.js + ludo game.js 방식 그대로 |
| 첫 화면 카드 "N명 게임 중/대기 중" | 아래 8-1 |
| 이용 통계(방문·시작·끝, 관리자 통계 창)·연말 결산 | acct.js 자동 + SQL `stat_bump2`·`wrap_g3`, wrap.js 등록 |
| 업적·레벨 보상·업적 보상 아이템 받기 알림 | game.js 서버 흐름(3) + SQL |
| 게임 상점(버튼 이름 "상점") + 상단 "칭호·닉네임은 공통 상점 →" | `#look` 규격, 링크는 acct.js 자동 |
| 공통 상점(칭호·닉네임 효과 사고 장착) | acct.js 자동 (게임 상점에서 팔지 않음) |
| 특별 스킨 움직이는 겉면(공 등) | ballfx.js `fx:[kind,colA,colB,세기]`, 번쩍임 없음 |
| HOW TO PLAY(기기 감지, 처음 1회 자동, 그림 장마다), 혼자 하기 창(봇 수준·코치 판) | how.js 등록 + 7 / `#modal` 혼자 하기 창 |
| 그래픽 가속 꺼짐 자동 저사양 + 안내 | gpu.js + view.js 적용 |
| 왼쪽 위 FPS·핑 | perf.js 자동 |
| 게임 화면 오른쪽 클릭 메뉴 막기(입력칸·링크 제외) | how.js 자동 |
| 새 버전 알림 띠 | upd.js 자동 + 모든 파일 `?v=` |
| 숨은 미리보기 잠금·친구 링크(기록 안 남음) | pvgate.js 자동 |
| 공유 미리보기(카톡 등) = 게임 라운지 | 공통 meta |
| 첫 화면 카드, NEW 배지 7일 뒤 자동 숨김 | 8 |
| 배경음·효과음, 소리 켜기/끄기 버튼 | bgm.js + snd.js, `#bSnd0`/`#bSnd` |
| 차례 시간 제한·시간 초과 자동 진행 | game.js `tick` |
| 예전 라운지(/yacht-dice/ 상점의 게임별 항목·"지금까지 받은 포인트" 목록, onecard/old.html) | 따로 빌드되는 앱이라 공통 틀 밖. 새 게임을 거기 열어야 하면 수한님께 확인(E) |
| 작업이 끝나면 본 서버까지(새 게임 첫 공개만 확인) | 9 |
| 빠른 매칭(첫 화면 `#bQuick`, 라운지 "빠른 매칭" 칩 `?qm=1`) | qmatch.js 자동(acct.js 가 부름), 게임은 `#bMake·#code·#bJoin·#home` 규격만 |
| 방장이 온라인 친구에게 방 초대(대기실 단추·친구 창·채팅 이름 메뉴) | acct.js 자동, `G3G`·`MAXG` 등록, 방 주소 `../xx/#코드` |
| 퀘스트 "모두 받기", 로그아웃 단추(이 기기만), 가입 창 별명 칸 | acct.js 자동 |
| 업데이트 내역 창(첫 화면 단추, 게임별 거르기) | news.js `GAMES` 등록 + script 한 줄, 공개 때 news.json 줄(B) |
| 상점 테마 32종을 3D 하늘·바닥·소품으로 | gpu.js 가 theme3d.js 를 저절로 부름(gpu.js 안 쓰면 theme3d.js 한 줄), 가리면 `PROF` 줄 |
| 배경음·효과음 음량 조절바(첫 화면·대기실·게임 화면) | snd.js 만 쓰면 자동 |
| 카드 게임 꾸미기 함께 쓰기(뒷면·앞면·탁자) | 카드 게임만 cardlook.js(G3CL), _handoff/cardlook.md |
| 업적 보상 칭호·닉네임 효과 v2 꾸밈 | deco.js `ACH` 표 + deco.css 끝에 추가 |
| 끝난 방은 방 목록에서 빠짐 | `room.advertise(G.pub&&G.phase!=="over"?…)` |
| 오류 기록·의견/신고 보내기 | report.js·ops.js 자동, 게임 키가 `^[a-z][a-z0-9]{1,15}$` 이면 SQL 필요 없음 |
| 홈 화면 설치·빠른 로딩(서비스 워커) | 새 최상위 폴더면 sw.js `DIRS` 등록 |
| 라운지 첫 화면: 내 게임(즐겨찾기 ☆·최근)·같이 하기 줄, 주간 랭킹·시즌·출석 | quick.js·lrank.js 자동, 카드 `data-live` 만 맞추면 됨 |
| 휴대폰: 떠 있는 채팅·초대 단추가 창 아래 칸을 가리지 않음 | kit.css `.scr` 아래 여백 자동, 게임 전용 창도 아래 66px 비움 |
| 업데이트 소식·공유 문구에 새 게임 | 공개 때 news.json·og:description(9) |
| 한국어/English 언어 설정(맨 위 줄 단추, 기기에 저장, `?lang=en`) — 새 게임도 영어로 끝까지 할 수 있어야 함 | i18n.js 자동 + `GAMES` 등록 + `en-xx.js` 사전, 업적·상품 이름은 `en-server.js`, 소식은 `en-news.js`(B) |
공통 부품이 새로 생기면 이 표에 한 줄 더한다. 표보다 `_ops/새게임-체크리스트.md` 가 새것이면 그쪽을 따른다.

## 2. 파일 구성 (게임 키 `xx`, 서버 접두어 `g3x`)
```
xx/index.html   ludo/index.html 복사 → ★ 칸과 #play 안만 바꿈
xx/engine.js    순수 규칙. window.XX = {new, reduce, 점수, ranking, 봇}
xx/view.js      three.js 장면 (three@0.160.0, 필요하면 cannon-es@0.20.0). G3GPU 필수
xx/game.js      ludo/game.js 뼈대 + 게임 규칙 연결
xx/bgm.js       G3SND 배경음·효과음
xx/xx.css       색·배경·게임 전용 요소
assets/xx/      bgm/ sfx/ fx/ how/ 꾸미기 그림, 출처.md
```
- script 순서(ludo 와 같음): importmap → `window.G3PREVIEW` → engine → g3kit/net → pvgate → nick → snd → bgm → stickers → deco → chat → gpu → view → game → acct(+`G3ACCT.init({game:"xx",mount:#acctBar,...})`) → perf → how(+`G3HOW.init({game:"xx"})`) → upd.
- 모든 css/js 에 `?v=MMDD-태그`, 바꿀 때마다 올림. 공유 meta 는 "게임 라운지" 공통, `<title>` 만 `게임이름 · 게임 라운지`.
- view.js: `G3GPU.ratio()` 해상도 상한, `opts()` 렌더러, `tune()` 그림자, `shadow(512)`, `go(now)` 30fps 상한. 쉬는 화면에선 그리기 멈추거나 줄임.

## 3. game.js (ludo/game.js 를 복사해 규칙 부분만)
- 그대로: 방 만들기/들어가기/나가기/관전(`G3CHAT.setRoom`, `wantWatch`), `dnm/rkn/dprep`, `SRV` 조건, 상점·순위·전적 함수, 소리 단추, 새로고침 복귀.
- 바꿈: `reduce`(방장만 상태 변경, 무작위는 `crypto.getRandomValues`), `tick`(차례 20~30초, 시간 초과 자동 진행), 봇, `paintPlay/advance`(일 번호대로 애니메이션), `sheetHTML`, 방 옵션, 상점 `CAT`, 업적 이름 `ACHN`.
- 서버: 사람끼리(로그인 2명+) `g3x_open → (g3x_play…) → g3x_close`, 봇 판 `g3_practice_add`, 끝나면 `g3x_claim → g3_claim_items → claim_level_rewards`. 순위 `g3_rank_board`, 전적 `g3_my_history`. 친구 링크·`?nodb` 는 기록 안 함.
- 비공개가 아닌 방은 모두 관전 가능. 혼자/봇 판은 pub=false.
- 방 목록 알림은 `room.advertise(G.pub&&G.phase!=="over"?…)` — 끝난 방이 "열려 있는 방"에 남지 않게.

## 4. 꾸미기·업적·보상 아이템
- 상점 종류 2~4개, 종류마다 기본 1 + 살 것 4~6개(rare/epic/legend, 60~300P) + 레벨 보상 + 업적 보상 1~2개. `data.k` 로 모양, **보이기만**(승패 영향 없음).
- 업적 10~14개, 합계 약 300~400P, kind='auto', metric='g3xx_…'(서버 기록으로만).
- 업적 보상 계정 꾸미기(칭호 2, 닉네임 효과 1, 테마 1): `lv:999`, `ach:"업적id"`. CSS 는 B 대로 끝에 추가(csso restructure 금지).
- 성능: 텍스처 재사용, draw call 추가 없이 셰이더/emissive, soft GPU 12fps, reduced-motion 이면 멈춤. **번쩍임 금지.**

## 5. 서버 SQL (수한님이 Supabase 에서 실행)
저장소 `_sql/<게임>/g3-N-xx.sql`(밑줄 폴더라 사이트에 안 보임, 본보기는 `_sql/` 의 최근 파일과 `/mnt/project-files/g3-sql/` g3-1~5). 운영 실행은 그 일을 하는 스레드·PR 에서 수한님께 직접 승인받은 뒤에만.
- 기존 함수를 고치는 파일은 맨 위 "0) 안전장치"에서 운영 정의 md5 를 대조하고 다르면 전체 취소. 공용 정의가 겹치는 SQL 은 하나씩 순서대로. 적용하면 파일 첫 줄에 적용 시각.
- 맨 위 한국어 설명: 더하는 것/바꾸는 것, 순서, 되돌리기, 확인 select.
- 추가: `g3x_open/…/close`(engine.js 와 같은 규칙, 너무 빠른 판 거르기, 로그인 2명 미만 안 남김), `g3x_claim`, (필요시) `g3x_best_board`, achievements·items insert(`on conflict do update`).
- 기존 것은 B 목록만, 실행 직전 서버 현재 정의를 읽고 값만 더함.
- `security definer set search_path=''`, `revoke … from public, anon; grant execute … to authenticated`.
- 실행 장소: 수한님 PC Edge("Browser 2") Supabase SQL Editor. 보여 주고 "실행" 승인 받은 뒤.
- **지인이 만든 SQL**: 지인 PR 의 `_sql/<게임>/*.sql`(밑줄 폴더라 사이트에 공개되지 않음). PR 이 main 에 합쳐지면 Claude 가 검토해서 Supabase 에 실행한다(수한님 지시 2026-12-09). 검토 기준: 새로 더하기(create/insert … on conflict)와 B 목록 값 추가만이면 실행. drop·delete·truncate·update(아이템 이름·값 외)·grant to anon·RLS/policy/auth 스키마 변경·포인트/경험치 계산 변경·기존 함수 로직 변경이 있으면 실행하지 말고 수한님께 카드로 묻는다. 실행 뒤 확인 select 결과를 PR 에 댓글로 남기고 파일 첫 줄에 `-- 실행됨 YYYY-MM-DD` 를 적는 PR 을 올린다.

## 6. 소리·그림
- bgm.js: 직접 지은 가락 `S.tracks.xx={bpm,len,vol,ev}` + `S.def` 효과음(파일 없어도 소리 남). 음원 파일은 `lounge-tools/mp3.sh`(96kbps, -18 LUFS). 저작권 있는 음원 금지, 출처는 `assets/xx/출처.md`.
- 그림은 코드로(Python Pillow, Canvas) 또는 니트로5(ComfyUI). `python lounge-tools/webp.py <폴더>` 로 webp.

## 7. HOW TO PLAY 그림 자동 만들기 (기본 단계, 매번)
1. `lounge-tools/how/xx.js` 를 다른 게임 것(`ludo.js`, `pool.js` …)을 본떠 작성: 실제 게임을 띄워 장면을 만들고 `shot(n,{어둡게+밝힐 곳, 화살표, 손가락/마우스/키 아이콘, 글})` 로 장마다 찍음.
2. `npm run serve`(저장소 루트, 8765) 상태에서 `node how/cap.js xx m ./xx.js`, `node how/cap.js xx pc ./xx.js`(루트판은 `LIVE=1`).
3. `python webp.py shots/how/xx --w 600`(m-N) / `--w 1440`(pc-N) → `assets/xx/how/`(루트·pv3 둘 다).
4. `g3kit/how.js` 에 `D.xx` 등록(B), how.js `?v=` 올림.
5. 그림을 눈으로 확인(가리키는 곳, 글자 잘림). 조작·화면이 바뀌면 다시 찍음.
- 규칙이 복잡하면 코치 판: `g3kit/tut.js`(G3TUT) 그대로 쓰고 game.js 에서 단계만 정의.

## 8. 첫 화면 카드
`index.html`, `pv3-…/home/index.html`, `pv3-…/lounge/index.html` 의 다른 카드와 같은 모양: `<a class="game" href="xx/" data-live="xx">` + `<span class="new" data-new="출시일(KST)">NEW</span>` + 300×160 SVG(코드로) + 설명 한 줄 + 태그(인원·봇전·3D) + "하러 가기 →". 미리보기 동안은 pv3 쪽에만(`data-pv`). NEW 는 7일 뒤 자동 숨김.

## 8-1. 지금 하는 사람 수 표시 (필수)
첫 화면 카드에 "N명 게임 중 / N명 대기 중" 이 뜨게 한다. 공통 부품(acct.js liveCount)이 세므로 게임 쪽은 아래만 지킨다.
- 카드에 `data-live="xx"`(루트·pv3 첫 화면 모두), acct.js 표 `G3G`·`GN2` 에 등록(B), `G3ACCT.init({game:"xx"})`.
- 방은 반드시 `net.js` Room 으로 만들고 상태 G 에 공통 필드를 둔다: `phase`("lobby" = 대기, 그 밖 = 게임 중), `players`, `pub`(공개 여부), 혼자 판은 `room.solo_()`(= solo). 이 필드로 acct.js 가 play/wait/solo/priv 를 판단한다.
- 점검: 미리보기에서 두 기기(또는 Supabase "lounge" 채널을 BroadcastChannel 로 흉내 낸 Playwright 두 창)로, 한쪽이 방에서 기다리거나 혼자 하기를 하면 다른 쪽 첫 화면 카드 숫자가 바뀌는지(나가면 0, 같은 사람은 한 번만).

## 9. 미리보기 → 본 서버
1. `pv3-f50e67874c58/xx/` 에 만듦(`G3PREVIEW="MMDD-HHMM"`). 관리자·친구 링크로만 열림.
2. 작업 가지 → PR → main 합치기(미리보기는 묻지 않고 올려도 됨).
3. 수한님께 미리보기 주소 + 친구 링크(미리보기 주소 + `?t=<친구 키>`, 키는 수한님께 따로 받음, 저장소에 적지 않음).
4. 본 서버: pv3/xx → `xx/`, `G3PREVIEW=""`, 바뀐 파일을 부르는 모든 페이지 `?v=…-live`, 루트 카드·NEW 날짜, 등록 줄 루트 사본 확인, 루트·pv3 news.json 같은 줄 + news.js ?v(영어 글은 `en-news.js`, 새 업적·상품 이름은 `en-server.js`), 영어 사전 루트 사본 + i18n.js ?v, 루트 모든 페이지 og:description 게임 목록·종 수. 합친 뒤 "실사이트 반영 확인"(Actions) 초록 확인. main 과 충돌하면 등록 줄·news 줄은 양쪽 다 살리고 ?v 는 둘보다 새 값. **새 게임 첫 공개는 수한님께 묻고.** 공개된 게임의 수정은 끝나는 대로 올림.
5. OneDrive 원본(카카오톡 받은 파일, g3-src)이 있으면 같이 맞춤. Pages 캐시 약 10분.

## 10. 최적화·버그 점검 (매번, 공개 전에 반드시)
`lounge-tools` 에서 `npm run serve` 후(시험 브라우저는 `--mute-audio`, 로그인 확인은 `zz` 로 시작하는 시험 계정만, 로그인 필요 없으면 `?nodb`, 여러 명 시험은 `?hubns=zz…`):
1. **빠른 점검** `node check.js xx` 와 `node check.js xx --soft`: 콘솔 오류·404, 규격 버튼(#acctBar #bSolo #bMake #bRec #bLook #nick), 390·1280 넘침/잘림, 첫 화면·게임 FPS, 시작/나가기 반복 뒤 메모리. "문제 없음" 이어야 함. `shots/check/xx/` 스크린숏 눈으로 확인.
2. **규격·제약 대조**: 1 의 순서·id 가 ludo 와 같은지, `git diff --stat main` 에서 A 의 파일이 B 의 등록 줄 말고는 안 바뀌었는지.
3. **규칙 엔진**: engine.js 를 node 로 봇끼리 수천 판 → 멈춤·무한 반복·예외 없음.
4. **방**: 한 컨텍스트 여러 페이지 `?net=bc&cid=<x>&debug` 로 만들기·들어가기·시작·시간 초과·방장/손님 새로고침·관전·같이 하기·나가기, 최대 인원까지.
5. **soft GPU**: `--soft` FPS 25~30, 쉬는 화면 그리기 멈춤, 그림자 512, 재사용·dispose.
6. 1-1 표의 공통 기능이 하나도 빠짐없이 동작하는지 표를 따라 하나씩 확인(첫 화면 카드 인원수 포함), 칭호·효과가 모든 이름에, 공개 방 관전, 우클릭 막힘, FPS·핑, 번쩍임 없음, D 자유 영역이 공통 요소와 안 겹침.
7. **F 법·저작권 점검 2차**: `assets/xx/출처.md` 가 모든 외부 파일을 덮는지, 이름·아이템·봇 이름에 상표·실존 인물 없는지, 현금성 요소·새 개인정보 입력칸 없는지.
8. **3D 테마**: 상점 테마 32종 중 대표 몇 개 + 기본 테마로 판·공·카드가 가려지지 않는지(`G3TH3D.set('<테마>')`).
9. **영어**: `?lang=en` 으로 첫 화면·혼자 하기·방·게임 중·결과·상점·업적 화면을 돌며 한국어가 남지 않는지 보고, `node _ops/i18n/find.js`(정식은 `--live`, acorn 필요)가 빠진 글 0 이어야 함. 영어 글이 길어 넘치거나 잘리지 않는지 390·1280 둘 다.
10. PR 을 열면 "라운지 PR 점검"(`_ops/check.py`) 노란 경고를 읽고 고친다(내 쪽에서 `python3 _ops/check.py --base origin/main`).
11. 찾은 문제는 고치고 실패한 점검만 다시(같은 문제 세 번 고쳐도 안 되면 멈추고 보고). 클라우드에서 못 한 것(실시간 2인, 실제 휴대폰)은 `_handoff/xx.md` "확인 못 한 것"에.

## 11. 보고
- 끝을 세 묶음으로: 고치고 확인한 것 / 승인을 기다리는 것 / 끝내 확인하지 못한 것(이유와 다음에 할 곳).
- **한국어로** 짧게: 만든 것, 미리보기 주소 + 친구 링크, 고른 규칙, 점검 결과(통과/고친 것/남은 것), 법·저작권 점검 결과, 수한님이 할 일(SQL 실행, E 예외 승인, 공개 승인).
- 스크린숏(390·1280)은 `/mnt/project-files/<게임>/` 에 두고 붙임. 새로 정해진 것은 프로젝트 기록 `<게임>.md` 에.

## 부록: 도구 (lounge-tools 가 설치)
| 도구 | 버전 | 쓰는 곳 |
|---|---|---|
| Git, GitHub CLI(gh) | 최신 | 받기·PR |
| Node.js LTS + npm | 20 이상 | 아래 npm 도구 |
| playwright (+Chromium) | 1.50 이상 | check.js, HOW TO PLAY 그림, 방 시험 |
| three | 0.160.0 (게임과 같게) | 3D, 오프라인 시험용 사본 |
| cannon-es | 0.20.0 | 물리 |
| http-server | 14 | `npm run serve` |
| csso-cli, terser | 최신 | CSS/JS 줄이기(닉 효과 CSS 는 `--no-restructure`) |
| Python 3 + Pillow, numpy | 3.10 이상 | 그림 만들기, webp.py |
| ffmpeg | 최신 | mp3.sh |
설치: Windows `powershell -ExecutionPolicy Bypass -File setup.ps1`, Mac/Linux `bash setup.sh`. 게임 페이지 자체는 three·cannon-es·supabase-js@2.45.4 를 CDN 에서 받으므로 설치 필요 없음.
