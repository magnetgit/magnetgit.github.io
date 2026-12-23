# 한방 야구 모델 만드는 스크립트 (블렌더)

블렌더를 파이썬에서 부르는 `bpy`(PyPI, 5.3.1)로 만든다. 그래픽 카드 없는 클라우드에서도 돈다(`pip install bpy numpy pillow scikit-image`).
이 폴더 안에서 `mkdir -p out` 한 뒤 차례로 실행한다. 결과는 `out/` 에 생기고 `pv3-…/assets/baseball/3d·tex` 로 옮긴다.

1. `man_build.py` 선수 몸·유니폼·모자·헬멧·장비 (부드러운 덩어리 `sdf.py`, `man.py` → 면 정리 → 요철·그늘 굽기) → `out/man.blend`
2. `export_man.py` 뼈대(`rig.py`)와 동작(`clips.py`)을 붙여 `out/player.glb`
3. `park.py` 야구장·관중 자리, `props.py` 공·배트·관중, `ground.py` 잔디·흙 그림
4. `rig_sheet.py` 동작 확인표(그림), `sim.js` 봇끼리 돌려 점수 맞추기: 저장소 루트에서 `node _ops/blender/baseball/sim.js`
