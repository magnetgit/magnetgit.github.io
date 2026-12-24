# 3D 장면 고급화 제작법 (볼링에서 처음 씀, 2026-12-24)

당구·포켓볼·다트·컬링에도 그대로 쓸 수 있는 방법입니다. 볼링 쪽 구현은 `bowling/view.js` 의 `loadRoom()` / `roomReady()` / `mirSync()` 를 보면 됩니다.
만드는 스크립트 원본은 비공개 저장소 `magnetgit/game-src` 의 `g3-bowling-room/` 에 있습니다(`make_tex.py`, `build_room.py`, `bake_room.py`, `pack.py`, `render.py`).

## 흐름 (전체 약 2분)
1. `python make_tex.py` : 재질 그림을 numpy + Pillow 로 직접 그림(이어 붙는 1024 타일, AI·외부 그림 없음). 나무 널판, 고무, 금속, 얼룩 판 등.
2. `blender -b --factory-startup -P build_room.py` : 창 없이 스크립트로 모델링. 게임 좌표(x 가로, y 위, z 앞이 +)로 짜고 `V(x,y,z)=Vector((x,-z,y))` 로 바꿔 넣음. bmesh 로 상자(모서리 bevel)·옆모양 뽑기·회전체 세 가지 도구만으로 충분했음. 묶음(오브젝트)마다 UV 두 벌: 첫째는 실제 크기 기준 타일, 둘째(`LM`)는 `smart_project` + `pack_islands`.
3. `blender -b --factory-startup out/alley.blend -P bake_room.py` : Cycles(OptiX, 160샘플, 디노이즈)로 `DIFFUSE` 굽기. `use_pass_direct/indirect=True, use_pass_color=False` 로 색을 뺀 빛만 구움. 오브젝트마다 재질에 `BAKE` 그림 노드를 넣고 활성으로 둠. 결과는 float 그대로 `.npy` 로 저장. 이어서 glb 내보내기(Draco, 그림은 WEBP, y-up).
4. `python pack.py <assets 폴더>` : 빛 값/2 를 sRGB webp 로 저장. 새까만 곳이 없게 바닥 빛(약 0.03)을 더함.

## 게임에서 (three.js r160)
- GLTFLoader + DRACOLoader 는 jsdelivr 의 `three@0.160.0/examples/jsm/` 에서 불러옴(디코더 `libs/draco/gltf/`).
- 구운 메시는 빛 계산이 없는 `MeshBasicMaterial({map, color, lightMap, lightMapIntensity: 2π×1.15, side: DoubleSide})`. 빛 지도 텍스처는 `colorSpace=SRGB, flipY=false, channel=1`.
- 빛나는 띠·등·화면은 재질 이름으로 골라 단색(또는 그림) Basic 재질로.
- 움직이는 부품은 glb 안에 `m_` 로 시작하는 이름으로 넣고, 원점을 게임이 잡는 자리에 둠. 게임이 떼어서 움직임(빛은 굽지 않고 Standard 재질).
- 바닥 윤기: 바닥 재질을 `transparent, opacity .9` 로 하고, 장면을 `scale.y=-1` 로 뒤집은 사본을 밑에 둠. 사본 재질은 clone 해서 `clippingPlanes`(y<0 만) 를 걸고 `renderer.localClippingEnabled=true`. 바닥은 `renderOrder=-1`. 각도에 따라 더 비치게 하려면 `onBeforeCompile` 로 `diffuseColor.a*=mix(1.06,.66,pow(1.-abs(viewDir.y),3.))`.
- 공 같은 물체: `PMREMGenerator.fromScene(scene)` 으로 만든 envMap 을 Standard 재질에 넣음(한 번만).
- 느린 기기(`G3GPU.soft`)는 뒤집은 사본·envMap 을 끔. 모델을 못 받으면 옛 코드 장면을 그대로 둠(`?noroom` 으로 시험).

## 크기와 성능 (볼링)
- 삼각형 약 5.7만, glb 0.7MB + 빛 지도 1.7MB. RTX 3060 PC 에서 CPU 4배 느리게 흉내 내도 끊김은 전과 같았음. 실제 휴대폰은 미확인.

## 빛과 색
- 따뜻한 천장 등(스폿) + 보라·분홍·하늘 LED 띠. LED 띠는 약하게(방출 2~3) 해야 구운 빛이 타지 않음.
- 번쩍이는 효과는 쓰지 않음(사용자 요청).

## 조심할 것
- 블렌더는 `--factory-startup` 으로 띄워야 재질 노드 이름이 영어로 나옴.
- 굽기 값이 2를 넘으면 잘림. 밝은 곳은 등 세기를 낮춤.
- 뒤집은 사본은 y<0 에 놓이므로, 바닥 아래로 실제 물체가 내려가는 구역(볼링의 핀 피트)은 clip 평면을 하나 더 써서 사본을 잘라 냄.
