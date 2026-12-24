#!/bin/bash
# mk.sh name "query" clip frames  -> /tmp/v/sh_name.jpg (가로로 이어 붙인 확인표)
d=$(node /tmp/v/sheet.js x "$2" "$3" "$4" ${5:-380} ${6:-520} | tail -1 | cut -d' ' -f1)
python3 -c "
from PIL import Image,glob
" 2>/dev/null
python3 - "$d" "/tmp/v/sh_$1.jpg" <<'P'
import sys,glob
from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+'/*.png'));ims=[Image.open(f).convert('RGB') for f in fs];w,h=ims[0].size
cols=min(len(ims),6);rows=(len(ims)+cols-1)//cols;o=Image.new('RGB',(w*cols,h*rows))
for i,m in enumerate(ims):o.paste(m,(w*(i%cols),h*(i//cols)))
o.save(sys.argv[2],quality=85)
P
