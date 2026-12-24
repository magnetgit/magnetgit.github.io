# 골프 인수인계

## 고급 장면 (2026-12-24, 브랜치 `golf-aaa`)
사용자 요청: 3D 게임들을 "AAA급처럼" 고도화. 골프는 그래픽·오브젝트를 새로 만들고, 시스템 개선은 제안 후 고른 것만.

### 무엇이 바뀌었나
- 새 파일 `pv3-…/golf/aaa.js` (`window.GAAA`): 하늘(코스 종류마다 그림 한 장 + 비), 땅 재질(위에서 본 코스 그림 × 가까이서 보이는 잔디·모래 결), 물(물결·하늘 비침·깊이·물가 거품), 나무(블렌더 모델 6종 × 멀리/가까이 2단계), 카메라를 따라다니는 풀, 꽃·갈대, 코스 바깥 언덕과 숲, 깃발, 고정 그림자(홀을 만들 때 한 번만 그림), 바람에 흔들림.
- `golf/view.js`: `makeHole()` 이 `makeHoleA()`(고급) 또는 `makeHole0()`(옛 코드)로 갈림. `paintGround(hi)` 가 고급일 때 더 크게 그리고 마스크(R 모래, G 깎은 잔디, B 길)도 만듦. 소품은 `decor()`·`dcProps()` 에서 `AA.prop()` 으로, 채 머리는 `buildClub(k,putt,ci)` 에서 기본 채(classic)일 때만 블렌더 머리(드라이버·아이언·퍼터)로 바뀜. 상점 채 5종은 그대로 `skins.js`.
- 에셋 `assets/golf/aaa/` 약 1.6MB: `nature.glb`(나무·바위·선인장), `props.glb`(채 머리 3종, 티 표시, 벤치, 공 닦개, 풍차·날개, 등대, 눈사람, 골프 카트), 재질 그림 10장, 하늘 7장.
- HOW TO PLAY 그림 8장을 새 장면으로 다시 찍음(미리보기 폴더만).
- 첫 화면에서 공이 없을 때 나던 오류(`ballAng`) 한 줄 고침.

### 바뀌지 않은 것
- 규칙·거리·바람·지형 높이·나무에 걸리는 판정(`phys.js`, `course.js`)은 손대지 않음. 나무 모델은 판정과 같은 크기(잎 뭉치 중심 높이 5, 반지름 2.5 × 나무 크기).
- 배경음·효과음, 상점 품목, 서버(SQL) 없음.

### 옛 장면으로 돌아가는 때
- 주소에 `?noaaa`, 소프트웨어 그리기(`soft3d`), WebGL2 가 아님, 에셋을 못 받음, 만드는 중 오류 → 옛 코드 장면 그대로.
- 느린 기기(`lite`)는 그림자·땅 그림 크기와 풀 수를 줄임.

### 만드는 법
스크립트 원본은 비공개 저장소 `magnetgit/game-src` 의 `g3-golf-aaa/`.
1. `python make_tex.py`, `python make_leaf.py`, `python make_sky.py` : 재질·나뭇잎·하늘 그림(numpy + Pillow, AI·외부 그림 없음).
2. `blender -b --factory-startup -P build_nature.py`, `… -P build_props.py` : 모델(Blender 5.2, 창 없이). 색은 꼭짓점 색, 그림은 glb 에 넣지 않음. `render_*.py` 는 확인용.
3. 결과를 `assets/golf/aaa/` 에 복사.
4. HOW TO PLAY 그림: 공용 `how/cap.js` 는 소프트웨어 그리기라 옛 장면이 찍힘. 그래픽 카드로 띄우는 `capgpu.js` + `how-golf.js`(4장) 를 씀.

### 확인한 것
- PC 1280, 휴대폰 390 세로·가로(흉내), 코스 6종, 비, `?noaaa`, 상점 테마(sakura·winter·cave)에서 조준선·착지 원·깃발 가림 없음, 봇전 3홀 끝까지 오류 없음.

### 확인 못 한 것
- 실제 휴대폰에서의 속도·발열, 2인 이상 방, 공 날리기 놀이(`GV.big`) 화면, 상점 미리보기 화면에서 채 머리 모습.

### 정식 반영 (2026-12-24, 사용자 "바로 정식까지")
- 같은 PR 에서 루트에도 넣음: `golf/view.js`·`golf/aaa.js`(미리보기판과 같은 파일), `golf/index.html` 의 한 줄, `assets/golf/aaa/`, `assets/golf/how/`.
- `g3kit/how.js` 의 golf `v` 를 `1224g` 로(두 판), `news.json`·영어 사전 한 줄(두 판), 공용 `news.js`·`how.js`·`i18n.js` 의 `?v` 올림.
- 다른 게임의 미리보기 변경은 건드리지 않음.

## 연습 · 오늘의 문제, 그린 경사 표시 (2026-12-24, 미리보기 `golf-prac` → 정식 `golf-prac-live`)
사용자가 고른 것: 연습·도전(오늘의 문제 포함)과 그린 경사 표시. 느린 다시 보기는 넣지 않음("골프는 느린 다시보기는 안넣어도 될거같은데").

- 첫 화면 `#bPrac` "연습 · 오늘의 문제" → 창(`pracOpen`). `startPrac(kind,course)` 가 봇 없는 혼자 판을 만들고 대기실을 건너뛰어 바로 시작(`paint()` 의 prac 가지).
- `G.opts.prac`: `{k:"free"}`(코스 골라 연습) 또는 `{k:"daily",day,holes:[…]}`. `reduce` 의 start 가 `prac.holes` 를 그대로 씀. 시간 초과 없음(`tick`, `#fTimer`).
- 오늘의 문제: `dailyHole(날짜)` 가 날짜 숫자로 홀·깃발·바람·날씨(비 제외)를 정함. 기기 날짜 기준이라 같은 날이면 모두 같음. 최고 타수와 도전 횟수는 이 기기의 `localStorage["g3golf-daily"]` 에만 저장(서버 없음).
- 순위·전적·포인트에 남지 않음: 혼자 판은 `srvSync` 가 건너뛰고, `srvPractice` 는 봇이 있어야 올림.
- 그린 경사 표시: `view.js` 의 `slopeBuild/slopePose/slopeSync`. 내가 퍼터를 잡고 조준할 때만, 공과 깃발 가운데 둘레의 그린에 작은 화살표를 깔고 내리막(`-C.grad`) 쪽으로 천천히 흘림. 흰색 <1%, 노랑 <2.5%, 주황 그 이상. 움직임 줄이기면 멈춘 화살표. 옛 장면에서도 나옴.
- `g3kit/how.js`(미리보기판만) golf 규칙에 두 줄, `v` 1224h. 영어는 `en-golf.js`.
- 2026-12-24 사용자 "정식으로 올리자" → 루트에도 넣음(두 판의 `golf/` 코드는 같고 `?v` 만 다름).
- 정식에 올릴 때 한 일: `golf/game.js`·`view.js`·`golf.css`·`index.html` 의 단추 한 줄을 루트에 복사, `how.js`·`en-golf.js`·`news.json`·`en-news.js` 를 루트에도, `?v=…-live`.
- 확인 못 한 것: 실제 휴대폰, 자정을 넘길 때의 오늘의 문제, 영어 화면의 글자 넘침.
