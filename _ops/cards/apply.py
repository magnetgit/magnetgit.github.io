"""첫 화면 카드 그림을 3D 이미지로 끼움.  python3 _ops/cards/apply.py <index.html> <assets 앞 경로> <?v 태그>"""
import re, sys
f, pre, tag = sys.argv[1:4]; t = open(f, encoding='utf8').read()
# 그림이 있는 게임(털뭉치 보더즈·야구 카드는 그 게임 대화가 맡음)
G = 'yacht onecard darts bowling golf pool carom ludo yut hockey tabletennis freecell spider crossword klondike alkkagi omok curling mines quiz hills plane mage'.split()
img = lambda g, k='': f'<img class="pic" src="{pre}assets/{g}/home-card.webp?v={tag}" width="900" height="480" alt="" loading="lazy" decoding="async"{k}>'
ART = r'<div class="art(?: two)?" aria-hidden="true">.*?</div>'
n = 0
for g in G:
    t, c = re.subn(r'(<a class="game" href="[^"]*/?(?:%s)/"[^>]*>(?:(?!</a>).)*?)%s' % (g + ('|yacht-dice' if g == 'yacht' else ''), ART), lambda m: m[1] + '<div class="art" aria-hidden="true">' + img(g) + '</div>', t, count=1, flags=re.S)
    n += c; c or print('없음', g)
t, c = re.subn(r'(<div class="game duo">(?:(?!<div class="body">).)*?)' + ART, lambda m: m[1] + '<div class="art two" aria-hidden="true">' + img('raid', ' data-k="rogue"').replace('home-card', 'home-card-rogue') + img('raid', ' data-k="raid"') + '</div>', t, count=1, flags=re.S); n += c
# 그 게임 대화가 svg 안에 넣어 둔 그림 카드(예: 털뭉치 보더즈)도 주소·?v 는 그대로 두고 같은 모양으로
t = re.sub(r'<svg viewBox="0 0 300 160"><rect [^>]*/><image href="([^"]+)"[^>]*/></svg>', r'<img class="pic" src="\1" width="900" height="480" alt="" loading="lazy" decoding="async">', t)
t = re.sub(r'(<img class="pic" src="[^"]*assets/board/home-card[^"]*") width', r'\1 style="object-position:100% 50%" width', t)  # 여우가 오른쪽 끝에 있어 오른쪽을 살림
CSS = '''/* 3D 그림 카드: 카드 위 칸을 그림으로 꽉 채움(요트 로그라이크·주사위 원정대 카드는 도트 그림 둘을 나란히) */
.art .pic{display:block;width:100%;height:100%;min-height:0;object-fit:cover;transition:transform .4s}
.game:hover .art .pic{transform:scale(1.04)}
.art.two{grid-template-columns:1fr 1fr;gap:4px;background:var(--rim)}.art.two .pic{image-rendering:pixelated}.art.two .pic+.pic{object-position:50% 100%}.game.duo:hover .art .pic{transform:none}
@media (max-width:680px){.art:has(>.pic){height:auto;aspect-ratio:15/8;max-height:230px}.art.two:has(>.pic){aspect-ratio:auto;height:190px}}
@media (min-width:681px) and (max-width:980px){.games{grid-auto-flow:row dense}.game.duo{grid-column:span 2}}
@media (max-width:480px){.art.two:has(>.pic){grid-template-columns:1fr;grid-template-rows:1fr 1fr;height:370px;max-height:none}}
@media (prefers-reduced-motion:reduce){.art .pic{transition:none}}
'''
if '.art .pic{' not in t: t = t.replace('.new{z-index:1}\n', '.new{z-index:1}\n' + CSS, 1) if '.new{z-index:1}\n' in t else t.replace('</style>', CSS + '</style>', 1)
open(f, 'w', encoding='utf8').write(t); print(f, '카드', n, '개')
