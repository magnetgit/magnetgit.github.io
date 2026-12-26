import sys;pass
exec(open('claw.py').read())
bpy.ops.wm.read_factory_settings(use_empty=True)
build();print({k:v for k,v in P.items()})
B=names('칼날');pr=lambda t,g:print(f'{t}: {g[0]:.1f}  {g[1]} / {g[2]}',flush=True)
ARM=names('팔뚝판','뾰족판','팔꿈치','위팔','손목 고리','손목 고무');FR=[n for n in OB if OB[n][1]=='hand'];OWN=names('회전축');RODS=[n for n in OB if OB[n][1].startswith('m_rod')];LK=[n for n in OB if OB[n][1]=='m_lock1'];FG=[n for n in OB if OB[n][1][:2] in('fg','th')]
pose((0,0,0));pr('접힘: 칼날-팔',gap(B,ARM));pr('접힘: 칼날-손과 틀',gap(B,[n for n in FR if n not in OWN and not n.startswith(('받침턱','뒤 받침'))]));pr('접힘 칼날-칼날',gap(B[:1],B[1:]));pr('접힘 칼날-피스톤막대',gap(B,RODS));pr('접힘 잠금-원판',gap(LK,names('원판','칼날')));pr('접힘 받침',gap(B,names('뒤 받침')))
pose((0,0,0),lock=False);pr('풀림',gap(LK,names('원판','칼날')))
pose((1,1,1));pr('폄 잠금-원판',gap(LK,names('원판','칼날')));pr('폄: 칼날-틀',gap(B,[n for n in FR if n not in OWN and not n.startswith(('받침턱','뒤 받침'))]));pr('폄: 칼날-주먹',gap(B,FG));pr('폄: 막대-칼날',gap(RODS,B));pr('폄: 틀-주먹',gap(FG,names('틀 바닥','옆판','받침턱')))
pose((1,1,1),fist=0);pr('폄: 칼날-편 손',gap(B,FG))
if len(sys.argv)>1:
    w=(9e9,)
    for i in range(0,41):
        t=i/40;pose((t,t,t),lock=False)
        for nm,a,b in(('팔',B,ARM),('틀',B,[n for n in FR if n not in OWN and not n.startswith(('받침턱','뒤 받침'))]),('잠금',LK,names('원판','칼날')),('막대',B,RODS),('막대-틀',RODS,[n for n in FR if not n.startswith(('피스톤','통 테'))]),('잠금-틀',LK,[n for n in FR if n!='잠금 축'])):
            g=gap(a,b)
            if g[0]<2:print(f'  t={t:.3f} {nm} {g}')
