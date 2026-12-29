# 첫 화면 카드 그림 만들기

- `kit.py` 공용 도구(재질·모양·카드·주사위·조명·카메라), `scenes.py` 게임별 3D 장면 21개. Blender 를 파이썬 모듈로 쓰며 그래픽 카드 없이도 한 장에 30초쯤 걸린다.
  - 준비: `pip install bpy pillow`, 글꼴은 `npm pack pretendard@1.3.9` 를 풀어 `CARD_FONT=<…/Pretendard-ExtraBold.otf>`
  - 빠른 초안: `python3 _ops/cards/scenes.py yacht pool --draft` · 완성: `--draft` 없이 · 전부: `all` (결과는 `CARD_OUT`, 기본 `/tmp/cards`)
- 퀴즈쇼 카드는 게임 속 참가자를 쓴다. 먼저 `npm i three@0.160.0` 을 한 폴더에서 `node <저장소>/_ops/cards/quiz-people.mjs <people.json>` 을 돌리고 `CARD_QUIZ=<people.json>` 을 준 뒤 `scenes.py quiz`.
- `pixel.py` 요트 로그라이크·주사위 원정대 카드(도트). 두 게임 묶음에서 꺼낸 게임 속 그림을 225×120 으로 합쳐 4배로 키운다.
- 규격: 900×480 webp, `assets/<게임>/home-card.webp`(로그라이크는 `assets/raid/home-card-rogue.webp`). 카드 칸 비율이 화면마다 달라 가장자리 10%는 잘릴 수 있으니 중요한 것은 가운데에 둔다.
- 끼우기: `python3 _ops/cards/apply.py <index.html> <assets 앞 경로> <?v 태그>`. 카드 안 태그는 `<div class="art"><img class="pic" src="assets/<게임>/home-card.webp?v=…" …></div>`.
- 새 게임은 `scenes.py` 에 장면을 하나 더하거나, 실제 게임 화면을 900×480 으로 찍어 같은 이름으로 넣는다.
- `archery/` 바람 양궁 카드. 게임 속 선수·활 모형이 바뀌면 다시 뽑는다: `export CARD_TMP=/tmp/archery-card; mkdir -p $CARD_TMP/three`, 거기서 `npm pack three@0.160.0` 을 `three/` 에 풀고 → `node _ops/cards/archery/dump.js`(3초) → `python3 _ops/cards/archery/render.py out.png`(1분쯤, 1800×960) → 900×480 webp 로 줄여 두 판 `assets/archery/home-card.webp` 에 넣고 `?v` 를 올린다. 구도와 빛은 `view.json`.
