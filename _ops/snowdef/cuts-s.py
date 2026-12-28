# 조합 책과 조합 창에 쓰는 작은 그림: cut/tw_*.webp(512px)를 높이 190px 로 줄여 이 저장소의 assets/snowdef/cut/s/ 에 둠(정식판과 미리보기 따로). 새 유닛 그림을 넣은 뒤 다시 돌림
# python3 _ops/snowdef/cuts-s.py <snowdef-assets>/assets/snowdef/cut pv3-f50e67874c58/assets/snowdef/cut/s      (작은 그림이 없으면 화면은 큰 그림을 대신 씀)
import os,sys
from PIL import Image
d,o=sys.argv[1:3];os.makedirs(o,exist_ok=True);n=t=0
for f in sorted(os.listdir(d)):
    if not f.endswith(".webp") or not f.startswith(("tw_","vh_")):continue
    i=Image.open(os.path.join(d,f)).convert("RGBA");h=min(190,i.height)
    i.resize((max(1,round(i.width*h/i.height)),h),Image.LANCZOS).save(o+"/"+f,quality=74,alpha_quality=60,method=6);n+=1;t+=os.path.getsize(o+"/"+f)
print(n,"장",t//1024,"KB")
