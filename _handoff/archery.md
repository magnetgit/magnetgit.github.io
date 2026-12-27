# 바람 양궁(archery) 인계 — 정식 공개 (2026-12-25)

맡은 대화: 프로젝트 스레드 "바람 양궁 만들기"(학원 PC). 같은 때 핀볼은 다른 스레드(노트북)가 만든다.

## 지금 상태
- 정식 공개(2026-12-25, 사용자 요청): 루트 `archery/`·`assets/archery/` 와 미리보기 `pv3-f50e67874c58/archery/` 두 판이 같은 내용. 루트는 `G3PREVIEW=""`, 자기 파일 `?v=1225-ar2-live`, 공용 파일 `?v=1225-ar3-live`. 고칠 때는 미리보기를 먼저 고치고 루트에 같은 내용으로 맞춘다.
- 사용자 요청(12-24~25): 여럿이 함께 하고 쏘는 중에도 끼어드는(난입) 양궁, 코드로만 단순하게 만들지 말고 PC 자원(Blender·AI 그림·소리)을 쓸 것, AAA급 수준으로.
- 규칙(초안 기본값, 사용자가 수치는 안 정함): 50m 과녁, 1~8명이 자기 사로에서 동시에 쏨. 화살 6·12·18발(3발 = 1엔드), 한 발 20초. 바람 3단계(산들바람·보통·돌풍), 같은 번째 화살에는 모두 같은 바람(판 번호 seed 로 정해짐). 꽂히는 곳 = 놓는 순간 조준점 + 바람 밀림(운 없음). 방장이 `{i,ax,ay,ms}` 로 다시 계산. 등수 = 점수 → 10점 수 → X 수.
- 조작: 누르고 있으면 당기며 확대, 끌어서 조준, 떼면 발사. 3.5초 넘게 당기면 손떨림이 커짐. Esc·오른쪽 단추·둘째 손가락 = 취소. 스페이스 + 방향키도 됨.
- 중간 참가: 선두가 마지막 세 발에 들어가기 전, 8명 미만일 때. 들어오면 첫 화살부터 같은 바람으로 쏨(`?fj=1`, Room `late:true`). 20초 넘게 자리를 비우면 남은 화살은 M.
- 봇 3수준(화살 평균 약 7.0 / 8.6 / 9.6점). 사람이 모두 끝나면 봇은 바로 마저 쏨.
- 서버 기록: 판이 끝나면 `g3_practice_add`(game `archery`, mode `<s|r><발>w<바람>`, stat `{a,w,t,x,m,n}`). SQL 두 개는 2026-12-25 02:45 KST 운영에 적용함(사용자 승인). 적용 뒤 확인: 체크 조건·함수 3개에 archery, `g3ar_best_board` 손님 실행 가능, 업적 12개 300P, 품목 5·5·5.
- 공통 등록 줄(pv3 만): acct.js(GN·GN2·UGN·OGN·URL_·RECG·ACHG·G3G·USEG·LATE·MAXG), how.js D.archery, wrap.js(GN·GE·GBG), news.js GAMES, i18n.js GAMES, theme3d.js PROF.archery(효과만 절반), sw.js DIRS, pv3 home·lounge 카드(data-pv, NEW 2026-12-25), news.json(pv3 만, 루트는 정식 공개 때).

## 파일
- `archery/engine.js` 규칙(AR), `view.js` 3D(AV), `game.js` 방·화면, `bgm.js` 곡·효과음, `archery.css`, `index.html`.
- `assets/archery/range/`(장면 glb·구운 빛·하늘), `sfx/`, `bgm/`, `how/`, `home-card.webp`, `출처.md`.
- SQL(적용됨): `_sql/archery/g3-40-archery-records.sql`(기록·순위 `g3ar_best_board`), `g3-41-archery-ach-shop.sql`(업적 12개 300P, 품목 arbow·ararrow·arface 15개, `g3ar_claim`). 40 다음 41, 다른 새 게임 SQL 과 동시에 돌리지 않음. 번호가 겹치면 뒤 번호로 바꿈.
- 영어: `g3kit/i18n/en-archery.js`, 설명서·카드 글은 `en-common.js`, 업적·품목은 `en-server.js`, 소식은 `en-news.js`.
- 설명서 그림 스크립트: `_ops/skill/lounge-tools/how/archery.js` (`?debug` 의 `window.__arPause` 로 멈춰 찍음).
- 장면·소리 만드는 스크립트(Blender `build_range.py`·`bake_range.py`·`retex.py`·`ai_tex.py`, ComfyUI `gen.py`·`mix.py`)는 저장소 밖 PC 작업 폴더에 있음. 장면 모양을 바꾸면 빛을 다시 구워야 하고, 질감만 바꾸면 `retex.py` 로 된다.

## 시험용 주소 꼬리표
- `?nodb`(서버 없이) `&net=bc`(같은 브라우저 창끼리 방) `&debug`(`__g3.solo(봇 수, 수준, 발, 바람)`, `__g3.shoot(x,y,1)`, `__g3.draw`, `__g3.watch`) `&turn=<ms>`(한 발 시간) `&nochase`(화살 따라가는 카메라 끔) `&nofx`(풀잎·궁수 끔) `&norange`·`&noassets`(코드 장면·합성 소리).

## 확인한 것 (PC 시험 브라우저, 소리 끔, ?nodb)
- 규칙 엔진 봇 6,000판: 점수 범위·합계·등수·같은 입력 같은 결과 문제 없음.
- 같은 브라우저 4창: 방 만들기·들어가기·봇·시작·동시에 쏘기·관전·중간 참가(단추와 주소)·방장 새로고침 복구·끝·한 판 더.

## 옆 사로 궁수 새 모형 (2026-12-27, 미리보기에만)
- 사용자 지적("활 쏘는 캐릭터가 너무 밤티") → 시안 셋 중 1안(양궁 선수: 벙거지, 가슴 보호대, 팔 보호대, 허리 화살통)을 고름. 동작은 무료 에셋을 먼저 찾으라고 함.
- `assets/archery/archer/archer.glb`: 뼈 30개(`root hips spine chest neck head`, 팔 `uarm farm hand fng1 fng2 thb1 thb2`, 다리 `thigh shin foot toe`, 활 자리 `prop`, 시위 거는 자리 `sock`), 동작 `idle nock draw aim loose`(30fps). 꼭짓점 속성 `_JM`(1 = 유니폼 근처)으로 자리 색을 입힘(주황 천만 바뀌고 살·보호대·깃은 그대로).
- `view.js`: `loadArcherModel` → `upArcher`(막대 궁수를 모형으로 바꿈, 활은 `prop` 뼈에 붙임) → `stepModel`·`playA`·`strA`(시위는 `sock` 뼈 위치로 당김). 모형을 못 불러오면 예전 막대 궁수가 그대로 남음. `?noarcher` 로 끌 수 있음. 모형 파일만 바꿀 때는 `ARV` 를 올림.
- 만든 곳(저장소 밖, 학원 PC): `C:\dev\g3-archery-dev\char\b\`(`build1.py` 모형 다듬기 → `build2.py` 뼈대·무게·동작 → `export.py`, `poses.py`·`jumps.py` 점검), 그림·3D 변환은 `C:\AI-tools\archery\`(`gen.py char|apose`, `t3d.py`, `i2i.py`).
- 점검: 한순간 튀는 뼈 없음(`jumps.py`, 놓는 순간 손가락 펴짐 제외), 조준 때 손목 꺾임 왼 24도·오른 30도, 손과 시위 사이 0cm.
- 2차 다듬기(12-28): 얼굴을 큰 갈색 눈·눈썹·웃는 입·볼 홍조로 다시 그림(`facepaint2.py`), 살색을 밝고 따뜻하게·가슴 보호대를 흰색으로(`build1.py tone`), 어깨 무게 고르기, 게임에서 머리 1.1배와 그늘 밝히기(`view.js` 셰이더). 남은 차이: 깃 없는 둥근 티셔츠, 짧은 머리(시안은 단발), 팔 보호대 가장자리가 가까이서 거칢, 당기는 팔 소매가 조금 부풂 — 모두 모형을 다시 뽑아야 고쳐짐.
- 3차(12-28): 모형을 다시 뽑음(깃 있는 셔츠). 작업 폴더 `g3-archery-dev/char/b3`, 뼈대·동작은 2차와 같음. 등 쪽 바랜 색은 `build1.py`에서 주황으로 다시 칠함(그림을 고친 뒤에는 `im.pack()`을 해야 저장됨). 앞 판 모형은 `char/b/archer.glb`와 앞 커밋에 있음. 남은 차이: 머리가 단발이 아님, 팔 보호대가 회색 띠, 게임 조명에서 주황이 노랗게 보임.
- 4차(12-28): 당기는 자세를 새 모형 치수로 다시 잡음(`char/b3/build2.py`, 손목·손 축 다시 잼, 팔꿈치 방향은 직접 지정). 여자 선수(단발) 추가: 작업 폴더 `g3-archery-dev/char/b4`, 파일 `archer/archer_f.glb`. 고르기: 상점의 선수 탭, 이 기기에 `g3-ar-ch`(0 남자, 1 여자)로 저장하고 방에는 `{t:"ch",v}` 로 알림(players[].ch, 서버 SQL 없음). 봇과 알리지 않은 사람은 자리 번호 홀짝. 시험은 `g3-archery-dev/test/chtest.js`. 5차(12-28): 벙어리장갑 손을 잘라내고 손가락이 따로 있는 손을 스크립트로 만들어 붙임(`build2.py`, 손가락 뼈 f11~f43·thb, 손 모양 RELAX·GRIP·HOOK·OPEN, 활은 엄지와 검지 사이로 35도 비껴 쥠). 남은 것: 계정에 저장해 기기를 바꿔도 남게 하려면 서버 SQL 필요(사용자 승인 뒤).
- 6차(12-28): 사용자가 정한 방식 = 원화를 모든 방향에서 먼저 그리고 그것으로 모형을 만든다. 작업 폴더 `g3-archery-dev/char/n3`(남)·`n4`(여), 공용 도구 `char/mv/`(`all.sh` 순서: b1 b2 cl rv → `refine.sh` 원화 → bake → clean → `export.py`). 머리·옷깃은 가슴 위 그림으로 따로 만들어 붙임, 쇄골·팔 비틀림 뼈 추가, 시위 거는 손은 세 손가락 끝마디로 걸게 함. `view.js` 자리 색 문턱을 새 주황에 맞춤(.16~.23). 원화 그림은 번호가 올라가며 쌓이므로 가장 큰 번호를 쓴다. 남은 흠: 여자 보호대 아래 가장자리 얼룩, 여자 등 쪽 옅은 자국, 손이 원화보다 통통함.
- 7차(12-28, 확대 다듬기): 시위 거는 손은 세 손가락 가운데·끝마디를 굽혀 시위를 감고 손을 조금 기울임(`build2.py` HOOK, huR). 옷깃 조각은 `build1.py`에서 눌러 폄. 보호대·끈·신발·귀 색은 `mv/bake.py` 의 polish 단계(`all.sh <d> pl`, clean 두 번 뒤 실행). 자리 색 바꾸기는 문턱 방식에서 이어지는 빼기 방식으로 바꿈(`view.js` 캐시 키 arjm3, `export.py` 가 살색·화살통 정점의 `_JM` 을 끔). 남은 흠: 남자 옆구리 끈 둘레 얼룩, 여자 보호대 옆면 작은 얼룩, 남자 등 끈 고리가 조금 떠 보임, 소매 끝이 거침, 손이 원화보다 두툼함. 확대 시험 도구 `test/cmp2.js`·`mont.py`.
- 8차(12-28, 별도 조각): 겉면 그림에서 색을 다시 칠하는 방식은 경계가 번져서 그만둠. 가슴 보호대·끈·고리·단추·남색 장식은 `mv/pieces.py`(`all.sh <d> pc`, pl 다음)가 두께 있는 별도 조각으로 만들어 몸에 합친다. 몸통을 (둘레 각도, 높이)로 펼친 판에서 모양을 찾고(보호대=흰 덩어리의 볼록 테두리, 끈=어두운 줄을 고리에서부터 따라감), 몸 겉면 위로 띄우고, 가중치는 가장 가까운 몸 면에서 가져오고, 판 밑에 가려지는 몸 면은 지운다. 셔츠 그림은 옷깃 말고는 한 가지 색으로 칠한다. 조각 재질(pc_guard·pc_strap·pc_buckle·pc_button)은 `_JM` 이 없어 자리 색이 안 걸린다. `view.js` 자리 색 식에 파랑/빨강 비율 조건을 더해 목 살색이 물들지 않게 함(캐시 키 arjm4). 손은 작고 얇게(build2 FU·FT·FL·FR·손바닥), 시위 거는 손은 손등 마디부터 굽힘(HOOK). 처음부터 다시 만들기: `bash mv/full.sh n3`. 남은 흠: 보호대가 원화보다 넓고 둥금, 목 바로 밑 작은 주황 조각, 남자 앞섶 둘레 옛 돋을새김, 등 쪽 끈 옆 옛 자국.
- 정식(루트) 반영은 사용자 확인 뒤: `assets/archery/archer/`, `archery/view.js`·`index.html ?v`, `출처.md`, 두 news.json 한 줄과 `en-news.js`.

## 남은 일 / 확인 못 한 것
- 실제 서버(Supabase) 방으로 두 기기 이상, 실제 휴대폰 손맛과 발열, 실제 소리 크기 — 사용자 확인 필요.
- 기록 저장·순위·업적·상점 구매를 zz 시험 계정으로 확인(가입·비밀번호 입력은 사용자가 해야 함).
- 2026-12-25 미리보기 실주소 확인: 친구 키로 열림·키 없으면 닫힘, 실서버 방 2명 + 중간 참가 1명 끝까지, 오류 없음.
- 정식 공개(사용자 승인 필요) 때: 루트에 폴더·assets·g3kit 같은 내용, `?v=…-live`, 루트 news.json 줄, og 목록과 종 수, 루트 첫 화면 카드.
- 수치(바람 세기 KX·KY, 손떨림, 20초, 봇 수준)는 사용자 의견을 받아서.
