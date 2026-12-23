"""만든 그림을 webp 로 바꿔 assets/<게임>/home-card.webp 에 넣음.  python3 _ops/cards/export.py <넣을 판 폴더, 예: pv3-…>"""
import os, sys, glob
from PIL import Image
dst = sys.argv[1]; src = os.environ.get('CARD_OUT', '/tmp/cards'); tot = 0
for p in sorted(glob.glob(src + '/*.png')):
    g = os.path.basename(p)[:-4]; o = f'{dst}/assets/' + {'rogue': 'raid/home-card-rogue.webp'}.get(g, g + '/home-card.webp'); os.makedirs(os.path.dirname(o), exist_ok=True)
    im = Image.open(p).convert('RGB'); im.save(o, lossless=True) if g in ('rogue', 'raid') else im.save(o, quality=84, method=6); tot += os.path.getsize(o); print(o, os.path.getsize(o) // 1024, 'KB')
print('합계', tot // 1024, 'KB')
