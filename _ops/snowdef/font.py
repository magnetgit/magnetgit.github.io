#!/usr/bin/env python3
"""게임 제목 글꼴(sdt.woff2)을 쓰는 글자만 담아 다시 만듦. 이름표(names.js)나 화면 글을 바꾼 뒤 실행.
쓰는 법: pip install fonttools brotli ; python3 _ops/snowdef/font.py <원본 BlackHanSans ttf>  (원본 주소는 assets/snowdef/출처.md)"""
import glob,io,os,sys
from fontTools.ttLib import TTFont
from fontTools import subset
P=os.path.join(os.path.dirname(__file__),'../../pv3-f50e67874c58/')
out=P+'assets/snowdef/font/sdt.woff2'
T=''.join(open(f,encoding='utf8').read() for f in glob.glob(P+'snowdef/*.js')+[P+'snowdef/index.html',P+'g3kit/i18n/en-snowdef.js',P+'g3kit/how.js'])
C={ord(c) for c in T}|set(range(32,127));old=TTFont(out).getBestCmap()
f=TTFont(sys.argv[1]);have=set(f.getBestCmap());new=(C&have)|(set(old)&have)
o=subset.Options();o.flavor='woff2';o.layout_features=['*'];s=subset.Subsetter(o);s.populate(unicodes=new);s.subset(f);f.flavor='woff2';f.save(out)
print('글자',len(old),'→',len(new),'새 글자:',''.join(map(chr,sorted(new-set(old))))[:400],os.path.getsize(out)//1024,'KB')
