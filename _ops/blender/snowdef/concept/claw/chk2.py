
exec(open('m2.py').read())
def fresh():bpy.ops.wm.read_factory_settings(use_empty=True);OB.clear()
fresh();armblade();BL=[n for n in OB if OB[n][1]=='w_blade'];HS=[n for n in OB if OB[n][1]=='hand']
for t in(0,.25,.5,.75,1):pose_sw(t,t in(0,1));print('칼',t,gap(BL,[n for n in HS if not n.startswith(('피스톤','통 테','돌림 고리'))]),gap(['잠금 못'],['칼뿌리','칼날']))
fresh();clawhand();C=names('발톱0','발톱1','발톱2');F=[n for n in OB if n not in C and not n.startswith(('발톱','마디01','마디11','마디21'))];F2=names('마디01','마디11','마디21')
for op,fi in(((0,0,0),0),((0,0,0),.5),((0,0,0),1),((1,1,1),0),((1,1,1),1),((.5,.5,.5),0),((.25,)*3,0),((.75,)*3,0),((0,0,0),.25),((0,0,0),.75)):pose_cl(op,fi);print('발톱',op,fi,gap(C,F),gap(C,F2))
fresh();sword();G=['큰 톱니'];T=[n for n in OB if OB[n][1].startswith('w_teeth')];PR=[n for n in OB if OB[n][1]=='prop']
for i in range(8):pose_gs(i/8);print('톱니',i/8,gap(G,T),gap(T,PR))
