#!/bin/bash
# 눈고개 수비대 정식 공개 첫 단계: 그림·모델은 복사하지 않고 루트로 옮겨 두 판이 한 벌을 함께 쓰게 하고, 코드만 루트에 복사함.
# 쓰기(저장소 맨 위에서): bash _ops/snowdef/release-move.sh <새 v 값, 예 1229-snowdef>
#   미리 해 보기: 저장소를 다른 곳에 복사한 뒤 그 안에서 MV=mv bash _ops/snowdef/release-move.sh <v>
# 사용자가 정식 공개를 허락한 뒤에만 실제 저장소에서 돌림. 공용 등록 줄(acct, how, wrap …)은 여기서 고치지 않음: _handoff/snowdef-공개점검.md
set -euo pipefail
P=pv3-f50e67874c58; V=${1:?새 v 값을 넣으세요}; MV=${MV:-git mv}
[ -d $P/assets/snowdef ] && [ ! -e assets/snowdef ] && [ ! -e snowdef ] || { echo "이미 옮겼거나 폴더가 없음"; exit 1; }
$MV $P/assets/snowdef assets/snowdef
cp -r $P/snowdef snowdef
# 1) 미리보기는 한 단계 더 올라가 루트의 자료를 부름
sed -i 's#\.\./assets/snowdef/#../../assets/snowdef/#g' $P/snowdef/{view,bgm,game,show}.js $P/snowdef/snowdef.css $P/home/index.html $P/lounge/index.html
# 2) 설명서 그림: how.js 는 두 판이 같은 파일이라, 자료가 루트에만 있는 게임(up:1)은 미리보기에서만 한 단계 더 올라감
python3 - "$P" <<'PY'
import sys
p=sys.argv[1]+'/g3kit/how.js';s=open(p,encoding='utf8').read()
a='"../assets/"+cfg.game+"/how/"';b='(data.up&&/\\/pv3-/.test(location.pathname)?"../":"")+"../assets/"+cfg.game+"/how/"'
c='snowdef:{title:"눈고개 수비대",'
assert s.count(a)==1 and s.count(c)==1
open(p,'w',encoding='utf8').write(s.replace(a,b).replace(c,c+'up:1,'))
PY
# 3) 도구의 폴더 이름
sed -i "s#$P/assets/snowdef#assets/snowdef#g" _ops/snowdef/cuts.mjs
sed -i "s#^out=P+'assets/snowdef#out=P+'../assets/snowdef#" _ops/snowdef/font.py
# 4) 정식 판: 미리보기 표시를 끄고 v 를 새 값으로
sed -i 's#window.G3PREVIEW="[^"]*"#window.G3PREVIEW=""#' snowdef/index.html
OLD=$(grep -o 'snowdef.css?v=[^"]*' $P/snowdef/index.html | cut -d= -f2)
sed -i "s#$OLD#$V-live#g" snowdef/index.html snowdef/snowdef.css
grep -rl "v=$OLD" $P --include=*.html --include=*.css | xargs sed -i "s#v=$OLD#v=$V#g"
echo "옮김. 남은 옛 주소:"; grep -rn '"\.\./assets/snowdef\|(\.\./assets/snowdef' $P --include=*.js --include=*.css --include=*.html | cut -c1-120 || echo "  없음"
