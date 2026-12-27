#!/bin/bash
# 눈고개 수비대 정식 공개 첫 단계: 코드와 작은 그림(글꼴, 게임 방법, 카드, 약 1MB)을 루트에 복사함.
# 모델·그림·효과·소리는 다른 저장소(magnetgit/snowdef-assets)에 있고 두 판이 같은 주소(index.html 의 window.SDA)를 부르므로 옮길 것이 없음.
# 쓰기(저장소 맨 위에서): bash _ops/snowdef/release-move.sh <새 v 값, 예 1229-snowdef>
# 사용자가 정식 공개를 허락한 뒤에만 돌림. 공용 등록 줄(acct, how, wrap …)은 여기서 고치지 않음: _handoff/snowdef-공개점검.md
set -euo pipefail
P=pv3-f50e67874c58; V=${1:?새 v 값을 넣으세요}
[ -d $P/assets/snowdef ] && [ ! -e $P/assets/snowdef/3d ] && [ ! -e assets/snowdef ] && [ ! -e snowdef ] || { echo "이미 복사했거나 큰 파일이 아직 남아 있음"; exit 1; }
cp -r $P/assets/snowdef assets/snowdef
cp -r $P/snowdef snowdef
sed -i 's#window.G3PREVIEW="[^"]*"#window.G3PREVIEW=""#' snowdef/index.html
OLD=$(grep -o 'snowdef.css?v=[^"]*' $P/snowdef/index.html | cut -d= -f2)
sed -i "s#$OLD#$V-live#g" snowdef/index.html snowdef/snowdef.css
grep -rl "v=$OLD" $P --include=*.html --include=*.css | xargs sed -i "s#v=$OLD#v=$V#g"
echo "복사함. 루트 sw.js 의 DIRS 에 snowdef 와 snowdef-assets 를 넣을 것(두 번째부터 빨리 뜸)"
