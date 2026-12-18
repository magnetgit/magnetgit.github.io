# PNG → WebP 바꾸기 (HOW TO PLAY 그림, 꾸미기 그림).  python webp.py <폴더나 파일...> [--w 600] [--q 82]
#   --w 를 주면 그 너비로 줄임(모바일 설명서 600, PC 1440). 원본 PNG 는 그대로 둠.
import sys, os
from PIL import Image
a = sys.argv[1:]; W = Q = None
if "--w" in a: i = a.index("--w"); W = int(a[i+1]); del a[i:i+2]
if "--q" in a: i = a.index("--q"); Q = int(a[i+1]); del a[i:i+2]
Q = Q or 82
if not a or a[0] in ("-h", "--help"): print(__doc__ or open(__file__, encoding="utf-8").readline()); sys.exit()
fs = []
for p in a:
    if os.path.isdir(p): fs += [os.path.join(p, f) for f in sorted(os.listdir(p)) if f.lower().endswith(".png")]
    else: fs.append(p)
for f in fs:
    im = Image.open(f)
    if W and im.width != W: im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    o = os.path.splitext(f)[0] + ".webp"; im.save(o, "WEBP", quality=Q, method=6)
    print(o, os.path.getsize(o) // 1024, "KB")
