# python save.py <폴더> : 클로(접힘, 중간, 폄)와 전설, 고대 무기 모형을 .blend 로 저장. 뼈 이름은 물체의 bone 속성에 있다
import sys,os;H=os.path.dirname(os.path.abspath(__file__));O=os.path.abspath(sys.argv[1]);os.makedirs(O,exist_ok=True)
R=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
exec(R('claw.py'));exec(R('m2.py').split("exec(open(",1)[0]+R('m2.py').split("read())",1)[1]);exec(R('stage.py'))
def sv(n):
    for k,(o,b) in OB.items():o.name=k;o['bone']=b
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(O,n+'.blend'),compress=True)
def go(b,L):
    OB.clear();stage(32);b()
    for n,f in L:f();sv(n)
go(build,[('claw_fold',lambda:pose((0,0,0))),('claw_mid',lambda:pose((.72,.5,.28),False)),('claw_open',lambda:pose((1,1,1)))])
go(armblade,[('legend_blade_in',lambda:pose_sw(0)),('legend_blade_out',lambda:pose_sw(1))])
go(clawhand,[('legend_claw_rest',lambda:pose_cl((0,0,0),.12)),('legend_claw_open',lambda:pose_cl((1,1,1),.12))])
go(sword,[('ancient_sword',lambda:pose_gs(0))])
