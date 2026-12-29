"""첫 화면 카드 장면. python3 _ops/cards/scenes.py <게임…|all> [--draft]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
DRAFT = '--draft' in sys.argv
S = {}
def scene(f): S[f.__name__] = f; return f
def studio(power=.45, top='#fff4e2', bot='#4a5560'): world(top, bot, power)
def three(t=(0, 0, 0), d=6, k=1, warm='#ffe2b8', cool='#cfe2ff'):
    """은은한 세 방향 조명"""
    t = Vector(t); light(t + Vector((-d * .75, -d * .45, d)), t, 90 * k * d * d / 9, d * .5, warm); light(t + Vector((d * .9, -d * .1, d * .7)), t, 36 * k * d * d / 9, d * .7, cool); light(t + Vector((0, d, d * .5)), t, 40 * k * d * d / 9, d * .5, warm)


@scene
def yacht():
    studio(); f = felt()
    box((9, 6, .3), f, (0, 0, -.15), bev=0); w = wood('#8b4f2a', '#5e3118')
    box((11, .55, .95), w, (0, 3.1, .2), bev=.12); box((.55, 8, .95), w, (-4.9, 0, .2), bev=.12); box((.55, 8, .95), w, (4.9, 0, .2), bev=.12)
    die(1, 5, 4, .95, (-.55, -.75, .48), (0, 0, 24)); die(6, 3, 2, .95, (.75, -1.15, .48), (0, 0, -31)); die(6, 4, 5, .95, (1.85, -.05, .48), (0, 0, 12)); die(5, 6, 3, .95, (.55, .55, .48), (0, 0, 52))
    die(3, 2, 6, .95, (2.75, -1.0, .48), (0, 0, 38)); plane(60, 60, mat('#2c1a14', .8), (0, 0, -.5))
    lth = mat('#7a3b22', .45, coat=.25, noise=('#5c2816', 5), bump=(.35, 60)); gold = mat('#e2b04c', .25, 1); dark = mat('#2a1310', .9)
    prof = [(0, 0), (.95, 0), (1.0, .06), (1.16, 2.1), (1.2, 2.18), (1.14, 2.24), (1.06, 2.18), (.92, .15), (0, .12)]
    g = [lathe(prof, lth, seg=96), lathe([(.93, .16), (1.055, 2.17)], dark), lathe([(1.03, .3), (1.045, .3), (1.06, .44), (1.045, .44)], gold), lathe([(1.12, 1.78), (1.15, 1.79), (1.165, 1.92), (1.135, 1.93)], gold)]
    group(g, (-2.6, .55, 1.0), (0, 82, 14)); group([], (0, 0, 0)); three((0, 0, 0), 6, .95)
    cam((.05, -6.5, 4.7), (.0, .0, .62), 41, (0, -.8, .8), 4)


@scene
def onecard():
    studio(); f = felt('#1c7a55', '#156044'); cyl(4.6, .3, f, (0, .6, -.15), bev=.02); w = wood('#7c4122', '#4c2411')
    bpy.ops.mesh.primitive_torus_add(major_radius=4.75, minor_radius=.32, major_segments=128); put(bpy.context.object, w, (0, .6, .02)); plane(40, 40, mat('#241a1c', .8), (0, 0, -1))
    deck(16, (-2.75, 1.0, .02), 1.05, '#b3322c', 12)
    for i, (r, s) in enumerate((('9', 'H'), ('9', 'C'), ('7', 'C'))): card(r, s, (2.6 + i * .1, 1.05 + i * .05, .03 + i * .02), (0, 0, -14 + i * 17), 1.05, '#b3322c')
    hand = [('3', 'S'), ('A', 'H'), ('2', 'C'), ('A', 'S'), ('JOKER', None)]
    for i, (r, s) in enumerate(hand):
        a = (i - 2) * 13; p = Vector((0, -1.35, 1.3)); rad = 2.3; t = R(a); m = Matrix.Rotation(R(58), 4, 'X') @ Matrix.Translation((rad * math.sin(t), rad * math.cos(t) - rad, i * .028)) @ Matrix.Rotation(-t, 4, 'Z')
        o = card(r, s, w=1.35, back='#b3322c'); o.matrix_world = Matrix.Translation(p) @ m
    three((0, 0, 0), 6, .95); cam((0, -6.6, 3.9), (0, -.35, .85), 36, (0, -1.4, 1.4), 5)


@scene
def darts():
    studio(.35); bmat = mat(img=A('darts/board/classic.webp'), rough=.8, bump=(.2, 300))
    for i in range(-10, 26): box((.62, .2, 9), wood('#5c3420', '#3d2013', 1.4, (14, 14, 1), .45, .2), (i * .63, .35, 0), bev=.03)
    cyl(1.62, .28, mat('#15171a', .6), (0, .1, 0), (90, 0, 0), .04)
    o = plane(3.26, 3.26, bmat, (0, -.045, 0), (90, 0, 0)); bmat.node_tree.links.new(bmat.node_tree.nodes['Image Texture'].outputs[1], bmat.node_tree.nodes['Principled BSDF'].inputs['Alpha'])
    st = mat('#c9ccd0', .3, 1)
    for r in (.61, .74, .765, 1.2, 1.225):
        rr = r; tube([(rr * math.cos(R(a)), -.06, rr * math.sin(R(a))) for a in range(0, 360, 6)], .004, st, True)
    for k in range(20):
        a = R(k * 18 + 9); rod((.13 * math.cos(a), -.06, .13 * math.sin(a)), (1.22 * math.cos(a), -.06, 1.22 * math.sin(a)), .004, st)
    def dart(x, z, c, rot):
        s = mat('#d9dce0', .2, 1); fm = mat(c, .4, coat=.4); fm.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 0; g = [rod((0, 0, -.06), (0, 0, .22), .006, s, .014), rod((0, 0, .22), (0, 0, .28), .03, mat('#c79a3a', .25, 1), .042), rod((0, 0, .28), (0, 0, .78), .044, mat('#c79a3a', .25, 1), .04), rod((0, 0, .78), (0, 0, 1.2), .024, mat(c, .35), .02)]
        for i in range(9): g.append(cyl(.047, .02, mat('#6d5320', .4, 1), (0, 0, .34 + i * .045), bev=0))
        me = bpy.data.meshes.new('f'); p = [(.0, 0, 1.0), (.19, 0, 1.16), (.2, 0, 1.38), (.13, 0, 1.46), (0, 0, 1.42)]; me.from_pydata(p, [], [(0, 1, 2, 3, 4)])
        for i in range(4): o = bpy.data.objects.new('f', me.copy()); bpy.context.collection.objects.link(o); o.modifiers.new('s', 'SOLIDIFY').thickness = .008; put(o, fm, (0, 0, 0), (0, 0, i * 90 + 45), False); g.append(o)
        group(g, (x, -.05, z), rot, 1.25)
    dart(.01, .0, '#e23b30', (94, 0, 5)); dart(.0, .69, '#2f7de0', (100, 0, -6)); dart(.66, .3, '#f0b52a', (96, 0, 10))
    light((-3, -4, 4.4), (0, 0, 0), 420, 1.2, '#ffdca8'); light((3.5, -3, 1), (0, 0, 0), 60, 3, '#b8ccff'); light((0, -5, -2), (0, 0, 0), 40, 3)
    cam((-3.1, -4.1, .95), (.0, -.35, .13), 38, (0, -.4, .1), 6)


def pin_png():
    """게임의 핀 그림에서 작은 무늬만 지우고 빨간 띠는 그대로"""
    im = Image.open(A('bowling/pin/classic.webp')).convert('RGB'); im.paste(im.crop((0, 340, 256, 400)).resize((256, 130)), (0, 400)); p = OUT + '/tex/pin.png'
    im.paste(im.crop((0, 200, 256, 215)).resize((256, 200)), (0, 280)); im.save(p); return p


@scene
def bowling():
    world('#3a2a66', '#120a24', .5); lane = mat(img=A('bowling/lane/classic.webp'), rough=.16, coat=.8)
    plane(1.7, 14, lane, (0, 2.6, 0)); d = mat('#17131f', .35)
    for s in (-1, 1):
        cyl(.2, 14, mat('#1a1626', .3), (s * 1.06, 2.6, -.13), (90, 0, 0), 0); box((.9, 14, .1), wood('#b98250', '#9a6436', 1.5, (14, 1, 14), .25, .6), (s * 1.72, 2.6, -.04), bev=.02)
        for q in (0, 1): box((.05, 14, .05), mat(('#ff5fb4', '#4fd0ff')[q], emit=3.2), (s * (1.3 + q * .88), 2.6, .05), bev=.01)
    box((9, .3, 3), mat('#0c0914', .8), (0, 6.1, 1.5), bev=0); box((6.4, .2, 1.05), mat('#4a2a86', .35, emit=.35), (0, 4.0, 1.98), bev=.05)
    text('★   ★   ★', .52, mat('#ffd77a', emit=2.2), (0, 3.87, 1.93), (90, 0, 0), .02)
    pp = smooth_prof([(0, 0), (.1, 0), (.135, .03), (.2, .28), (.235, .5), (.2, .74), (.13, .95), (.105, 1.08), (.115, 1.2), (.15, 1.36), (.13, 1.5), (.07, 1.57), (0, 1.585)]); pm = mat(img=pin_png(), rough=.14, coat=.9)
    P = lambda x, y, r=(0, 0, 0), z=0: lathe(pp, pm, (x, y, z), r, 64)
    y0 = 2.0; dx = .36; dy = .5
    for row, xs in enumerate(((0,), (-.5, .5), (-1, 0, 1), (-1.5, -.5, .5, 1.5))):
        for x in xs:
            if row == 0: P(-.42, y0 - .12, (6, -52, 0), .32)
            elif row == 1 and x > 0: P(.62, y0 + .42, (-14, 48, 20), .3)
            elif row == 1: P(-.5, y0 + .75, (-28, -24, 0), .06)
            elif row == 2 and x == 0: P(.1, y0 + 1.2, (-34, 12, 0), .34)
            else: P(x * dx * 1.35, y0 + row * dy)
    ball(.5, mat(img=A('bowling/ball/galaxy.webp'), rough=.07, coat=1), (.08, y0 - .85, .5), (62, 20, 160), seg=96)
    light((-2.5, -2.5, 4), (0, 1.8, .5), 330, 1.5, '#fff0dc'); light((3, -.5, 3), (0, 2, .4), 130, 2, '#d8c8ff'); light((0, 4.0, 3.2), (0, 3.2, 0), 120, 1.4, '#ffe6c8')
    cam((-.95, -2.55, 1.35), (.05, 2.0, .72), 37, (0, 1.4, .7), 6)


def tree(x, y, s, z=0, c='#3f8f3f'):
    random.seed(int(x * 31 + y * 17)); m = mat(c, .85, noise=('#2a6a31', 3), bump=(.9, 7)); cyl(.09 * s, 1.0 * s, mat('#6b4429', .9), (x, y, z + .4 * s), r2=.05 * s)
    for i in range(7):
        a = i * 2.4; r = .33 * s if i else 0
        o = ball((.52 - .02 * i) * s, m, (x + r * math.cos(a), y + r * math.sin(a), z + (1.15 + .11 * i) * s), seg=32)
        t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = .22 * s; md = o.modifiers.new('d', 'DISPLACE'); md.texture = t; md.strength = .22 * s


def terrain(w, d, fn, m, loc=(0, 0, 0), n=160):
    me = bpy.data.meshes.new('t'); v = []; f = []; uv = []
    for j in range(n + 1):
        for i in range(n + 1): x = (i / n - .5) * w; y = (j / n - .5) * d; v.append((x, y, fn(x, y))); uv.append((x / 4, y / 4))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; f.append((a, a + 1, a + n + 2, a + n + 1))
    me.from_pydata(v, [], f); u = me.uv_layers.new()
    for l in me.loops: u.data[l.index].uv = uv[l.vertex_index]
    o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); return put(o, m, loc)


@scene
def golf():
    world('#cfe6ff', '#dfeccf', .8, ('#3f9be6', '#d5eefb')); g1 = mat('#62b544', .95, noise=('#57a83c', 40), bump=(.3, 150)); g2 = mat('#3f9138', .95, noise=('#347f31', 3), bump=(.6, 60))
    hole = (.75, .4); hz = lambda x, y: .1 * math.exp(-((x) ** 2 / 6 + (y - .3) ** 2 / 3))
    terrain(60, 50, lambda x, y: -.06 + (.5 * math.sin(x * .3 + 1) + .45 * math.sin(y * .35) + .8) * max(0, min(1, (y - 5) / 8)), g2, (0, 18, 0))
    o = terrain(9, 5.2, lambda x, y: hz(x, y + .3) - .12 * max(0, (x / 4.3) ** 2 + (y / 2.45) ** 2 - .82) * 6, g1, (0, .3, 0)); g1.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .1
    z = hz(*hole); cyl(.2, .02, mat('#0b120b', 1), (*hole, z + .004), bev=0); bpy.ops.mesh.primitive_torus_add(major_radius=.205, minor_radius=.016); put(bpy.context.object, mat('#ffffff', .4), (*hole, z + .01))
    rod((*hole, z), (*hole, 2.35), .026, mat('#f8f4ea', .3)); 
    me = bpy.data.meshes.new('fl'); n = 24; v = []; f = []
    for i in range(n + 1):
        t = i / n; y = .13 * math.sin(t * 5) * t; h = .36 * (1 - t); v += [(t * 1.2, y, 1.95 + h), (t * 1.2, y, 1.95 - h)]
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]; me.from_pydata(v, [], f); fl = bpy.data.objects.new('fl', me); bpy.context.collection.objects.link(fl); put(fl, mat('#e23a2c', .6), (*hole, 0))
    ball(.17, mat('#ffffff', .25, coat=.6, bump=None), (-.75, -.75, hz(-.75, -.75) + .165)); b = bpy.context.object
    t = mat('#ffffff', .3, coat=.5); nt = t.node_tree; c = nt.nodes.new('ShaderNodeTexCoord'); vv = nt.nodes.new('ShaderNodeTexVoronoi'); vv.inputs['Scale'].default_value = 26; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = .02
    nt.links.new(c.outputs['Object'], vv.inputs[0]); nt.links.new(vv.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], nt.nodes['Principled BSDF'].inputs['Normal']); b.data.materials[0] = t
    for x, y, s in ((-5.5, 7, 1.7), (-3.9, 9, 1.5), (-7.6, 9, 2.0), (4.4, 8, 1.8), (6.3, 7, 1.5), (7.8, 10, 2.1), (2.4, 11, 1.5), (-1.6, 12, 1.6), (.4, 13, 1.7), (-9.8, 12, 2.2), (10, 12, 2)): tree(x, y, s, .1)
    sand = mat('#ecd9a4', .95, bump=(.4, 60)); o = ball(1, sand, (-2.9, 1.6, .0), scale=(1.1, .5, .05))
    for x, y, zz, s in ((-6, 26, 9, 1), (5, 30, 10.5, 1.3), (1, 34, 12.5, .9)):
        for i in range(5): ball(1, mat('#ffffff', 1, emit=.35), (x + (i - 2) * 1.05 * s, y, zz + .2 * math.sin(i * 2)), scale=(1.1 * s, .8, (.55 + .25 * (i % 2)) * s), seg=24)
    sun((48, 12, -38), 3.6); cam((-.35, -4.6, 1.35), (.12, .8, 1.02), 41, (-.6, -.6, .3), 9)


def cue(tip, back, k=1):
    t = Vector(tip); d = (Vector(back) - t).normalized(); p = lambda a: t + d * a
    rod(p(0), p(.05 * k), .034 * k, mat('#3b7fc4', .8)); rod(p(.05 * k), p(.16 * k), .036 * k, mat('#f7f3e6', .3)); rod(p(.16 * k), p(4 * k), .037 * k, wood('#e3bd83', '#cfa367', 2, (1, 1, 1), .25, .6), .06 * k); rod(p(4 * k), p(9 * k), .06 * k, mat('#33150f', .2, coat=.8), .085 * k)


def table(cloth, pockets, wd):
    box((16, 10, .3), cloth, (0, 0, -.15), bev=0); rail = 4.4; b = .34
    for y, s in ((rail, 1),):
        if pockets:
            for x0, x1 in ((-7.5, -4.95), (-4.25, 4.25), (4.95, 8)): pass
        box((16, .5, b), cloth, (0, y + .25, b / 2), bev=.1); box((18, 1.0, .5), wd, (0, y + 1.0, .2), bev=.12)
        for x in (-5, -2.5, 0, 2.5, 5): ball(.07, mat('#f6efdc', .3), (x, y + .95, .45), scale=(1, 1, .2), seg=24)


@scene
def pool():
    studio(.35, bot='#20303a'); cl = felt('#1a8a5c', '#147049'); w = wood('#8a4a24', '#552a13'); x0 = 3.7; y0 = 2.55
    box((12, 9, .3), cl, (-2.0, -1.6, -.15), bev=0)
    box((9.5, .42, .34), cl, (-1.75, y0 + .26, .16), bev=.12); box((.42, 9.5, .34), cl, (x0 + .26, -2.9, .16), bev=.12)
    box((12, .95, .5), w, (-2.0, y0 + .92, .18), bev=.12); box((.95, 12, .5), w, (x0 + .92, -2.35, .18), bev=.12)
    bk = mat('#07090b', .7); cyl(.42, .56, bk, (x0 + .2, y0 + .2, .165), bev=0); bpy.ops.mesh.primitive_torus_add(major_radius=.44, minor_radius=.06); put(bpy.context.object, mat('#d8b25a', .25, 1), (x0 + .2, y0 + .2, .44))
    for i in (-5, -3, -1, 1): ball(.075, mat('#f6efdc', .3), (i, y0 + .92, .43), scale=(1, 1, .2), seg=24)
    r = .36; B = lambda n, x, y, rot: ball(r, mat(img=A(f'pool/ball/classic/{n}.webp'), rough=.05, coat=1), (x, y, r), rot, seg=96)
    B(0, -1.35, -1.1, (0, 0, 0)); d = 2 * r + .012; bx, by = .5, -.05; t = R(26); u = Vector((math.cos(t), math.sin(t))); v = Vector((-u.y, u.x)); ids = [[1], [11, 3], [6, 8, 14]]
    fx = {1: (18, 0, -8), 11: (8, 12, -20), 3: (22, 0, 10), 6: (14, 6, -14), 8: (20, 0, -4), 14: (6, 0, 14)}
    for i, row in enumerate(ids):
        for j, n in enumerate(row): p = u * (i * d * .866) + v * ((j - i / 2) * d); a, bb, c = fx[n]; B(n, bx + p.x, by + p.y, (a, bb, c))
    cue((-1.76, -1.3, .4), (-6, -3.4, 1.3), 1.25)
    three((.4, -.2, 0), 6, .85); cam((-.3, -5.5, 3.1), (.2, -.15, .3), 36, (0, -.6, .4), 5)


@scene
def carom():
    studio(.35, bot='#202c3c'); cl = felt('#2b6fc0', '#215a9f'); w = wood('#7a3f20', '#4b2512'); y0 = 2.7
    box((18, 9, .3), cl, (0, -1.7, -.15), bev=0); box((18, .42, .34), cl, (0, y0 + .26, .16), bev=.12); box((18, .95, .5), w, (0, y0 + .92, .18), bev=.12)
    for i in range(-7, 8, 2): ball(.08, mat('#f6efdc', .3), (i, y0 + .92, .43), scale=(1, 1, .2), seg=24)
    r = .4; G = lambda c, x, y: ball(r, mat(c, .05, coat=1), (x, y, r), seg=96)
    G('#fbf7ea', -1.7, -1.35); G('#d42a24', 1.15, 1.15); G('#d42a24', 1.75, -.75); G('#f4bd22', -.35, .85)
    dot = mat('#ffffff', .4, emit=.9); path = [(-1.7, -1.35), (.05, 2.35), (1.0, 1.35)]
    a = Vector((-1.35, -.85)); b = Vector((.2, 2.32)); c = Vector((.93, 1.62))
    for p, q, n in ((a, b, 9), (b, c, 3)):
        for i in range(n): k = p.lerp(q, (i + .5) / n); ball(.05, dot, (k.x, k.y, .06), seg=16)
    cue((-1.98, -1.93, .44), (-4.2, -6.6, 1.3), 1.25)
    three((.3, -.2, 0), 6, .85); cam((.3, -5.6, 3.3), (.1, .05, .2), 37, (0, -.4, .4), 5)


@scene
def ludo():
    studio(.45); plane(40, 40, wood('#7b4a2b', '#5a321a', .8, (1, 9, 9)), (0, 0, -.36))
    box((6.3, 6.3, .3), wood('#b7834d', '#94602f', 1.2), (0, 0, -.16), bev=.06); plane(6, 6, mat(img=A('ludo/board/classic.webp'), rough=.4, coat=.25), (0, 0, .0))
    pr = smooth_prof([(0, 0), (.3, 0), (.33, .05), (.3, .13), (.2, .22), (.14, .42), (.13, .5), (.19, .55), (.13, .6)], 6)
    def tok(c, x, y, z=0, r=(0, 0, 0)): m = mat(c, .18, coat=.9); group([lathe(pr, m, seg=64), ball(.2, m, (0, 0, .72), seg=48)], (x, y, z), r, 1.02)
    u = 6 / 11; q = lambda i, j: ((i - 5) * u, (5 - j) * u); R_, G_, Y_, B_ = '#e2412f', '#17a07f', '#f2ad16', '#5661de'
    tok(R_, *q(4, 8)); tok(R_, *q(5, 7), .5, (0, 14, 0)); tok(R_, -2.12, -2.15); tok(G_, *q(6, 3)); tok(G_, *q(5, 2)); tok(Y_, *q(3, 5)); tok(Y_, *q(2, 6)); tok(B_, *q(8, 5)); tok(B_, *q(7, 4)); tok(B_, 2.2, -1.75)
    die(6, 2, 4, .82, (.62, -1.5, .42), (0, 0, 28))
    three((0, 0, 0), 6, .8); cam((-.5, -5.9, 4.2), (.05, -.45, .25), 38, (0, -1, .4), 5)


@scene
def yut():
    studio(.45); plane(40, 40, wood('#7a4526', '#552c15', .8, (1, 9, 9), .6, .1), (0, 0, -.32)); box((5, 5, .26), wood('#e8c88f', '#d5ab68', 1.1, (1, 8, 8)), (-1.55, .35, -.15), bev=.06)
    ink = mat('#6b3a1c', .6); wh = mat('#fdf5e0', .4); red = mat('#c9402c', .4); O = Vector((-1.55, .35, 0)); s = 2.0
    N = [(-s + i * .8, -s) for i in range(6)] + [(-s + i * .8, s) for i in range(6)] + [(-s, -s + i * .8) for i in range(6)] + [(s, -s + i * .8) for i in range(6)] + [(k * a, k * b) for a in (-1, 1) for b in (-1, 1) for k in (s * .333, s * .667)] + [(0, 0)]
    for a, b in (((-s, -s), (s, -s)), ((s, -s), (s, s)), ((s, s), (-s, s)), ((-s, s), (-s, -s)), ((-s, -s), (s, s)), ((s, -s), (-s, s))):
        o = rod((O.x + a[0], O.y + a[1], -.02), (O.x + b[0], O.y + b[1], -.02), .028, ink)
    for x, y in set((round(a, 3), round(b, 3)) for a, b in N):
        big = abs(abs(x) - abs(y)) < .01 and (abs(x) > 1.9 or abs(x) < .01); cyl(.27 if big else .175, .05, ink, (O.x + x, O.y + y, 0), bev=.01); cyl(.225 if big else .135, .06, red if big else wh, (O.x + x, O.y + y, .005), bev=.01)
    def piece(c, x, y, k=1):
        for i in range(k): m = mat(c, .2, coat=.8); cyl(.25, .16, m, (O.x + x, O.y + y, .12 + i * .17), bev=.05); cyl(.13, .02, mat('#fff3d8', .4), (O.x + x, O.y + y, .205 + i * .17), bev=.005)
    piece('#d5392b', 2, -.4, 2); piece('#2c6bd1', -.667, .667); piece('#2c6bd1', .4, 2); piece('#d5392b', -1.2, -2)
    import bmesh
    def stick(loc, rot, flat=True):
        n = 28; L = 3.0; pts = [(.27 * math.cos(math.pi * i / n), .25 * math.sin(math.pi * i / n)) for i in range(n + 1)]; v = []; k = 24
        for j in range(k + 1):
            t = j / k * 2 - 1; q = 1 - .32 * abs(t) ** 3
            if abs(t) == 1: q *= .86
            v += [(x * q, t * L / 2, z * q) for x, z in pts]
        m = n + 1; f = [(j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i) for j in range(k) for i in range(n)]; g = [(j * m + n, j * m, (j + 1) * m, (j + 1) * m + n) for j in range(k)]
        me = bpy.data.meshes.new('y'); me.from_pydata(v, [], f + g + [tuple(range(m)), tuple(range(k * m, k * m + m))[::-1]]); me.materials.append(wood('#8c4f26', '#6a3515', 2.2, (7, 1, 7), .3, .5)); me.materials.append(wood('#f0d3a0', '#dfb878', 2.2, (7, 1, 7), .45, .2))
        for i, p in enumerate(me.polygons): p.material_index = 1 if len(f) <= i < len(f) + len(g) else 0; p.use_smooth = i < len(f)
        o = bpy.data.objects.new('y', me); bpy.context.collection.objects.link(o); bm = mat('#3a1c0c', .6); mk = []
        if flat is False:
            for a in (-.8, 0, .8):
                for w in (-1, 1): mk.append(rod((-.09, a - .09 * w, .235), (.09, a + .09 * w, .235), .02, bm))
        group([o] + mk, loc, rot)
    stick((1.95, .8, .15), (0, 180, 24)); stick((2.75, .45, .15), (0, 180, 6)); stick((2.4, -.6, .62), (8, 196, 62)); stick((3.05, -.3, .74), (-12, 8, -18), False)
    three((0, 0, 0), 6, .85); cam((.5, -6.1, 5.0), (.5, .1, .0), 41, (.5, -.3, .2), 6)


@scene
def hockey():
    world('#2a3a6a', '#0b1020', .5); ice = mat('#eef6fd', .12, coat=.8); W = 3.0; L = 5.2
    box((W * 2, L * 2, .2), ice, (0, 0, -.1), bev=0); rd = mat('#e23c3c', .3); bl = mat('#2f6fe0', .3)
    for y, m, w in ((0, rd, .1), (-1.8, bl, .1), (1.8, bl, .1)): plane(W * 2, w, m, (0, y, .004))
    def ring(x, y, r, m, w=.05): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=w / 2, major_segments=96); o = put(bpy.context.object, m, (x, y, .0)); o.scale.z = .15
    ring(0, 0, .8, bl, .09); ring(0, L, 1.3, rd, .09); ring(0, -L, 1.3, rd, .09); hole = mat('#8fa3b8', .8)
    for i in range(-9, 10):
        for j in range(-16, 17): 
            o = plane(.035, .035, hole, (i * .31, j * .31 + .15, .006))
    dk = mat('#18233f', .25, coat=.6)
    for s in (-1, 1): box((.5, L * 2 + 1, .5), dk, (s * (W + .25), 0, .1), bev=.12); box((.07, L * 2, .06), mat('#45c8ff' if s < 0 else '#ff5aa0', emit=5), (s * (W + .03), 0, .3), bev=.02)
    for s in (-1, 1): box((2.0, .5, .5), dk, (s * 2.25, L + .25, .1), bev=.12)
    box((2.6, .5, .1), mat('#04060c', .9), (0, L + .25, -.02), bev=0)
    ml = smooth_prof([(0, .02), (.6, .02), (.66, .08), (.62, .24), (.46, .27), (.34, .25), (.24, .3), (.2, .55), (.22, .7), (.14, .82), (0, .84)], 8)
    def mallet(c, x, y): lathe(ml, mat(c, .16, coat=.9), (x, y, 0), seg=96)
    mallet('#e8372f', -1.0, -2.35); mallet('#2c74ea', 1.0, 2.55); pk = mat('#ffcf33', .2, coat=.7)
    cyl(.4, .14, pk, (.35, -.75, .085), bev=.03); cyl(.25, .02, mat('#e59a12', .3), (.35, -.75, .155), bev=.005)
    for i in range(1, 7): cyl(.36 - i * .035, .01, mat('#ffd95e', .5, emit=.4), (.35 - i * .185, -.75 - i * .2, .012), bev=0).active_material.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .55 - i * .08
    light((-3, -4, 6), (0, 0, 0), 520, 3, '#fff2e0'); light((4, 2, 5), (0, 0, 0), 260, 3, '#cfe0ff'); plane(60, 60, mat('#0d1222', .6), (0, 0, -2.5))
    cam((-.9, -7.3, 4.3), (0, -.55, .1), 38, (0, -1.4, .2), 6)


@scene
def tabletennis():
    world('#40507a', '#141a2c', .6); top = mat('#1f63b8', .35, coat=.3); wh = mat('#f8fafc', .5); W = 3.05; L = 5.4
    box((W * 2, L * 2, .16), top, (0, 0, -.08), bev=.02)
    for s in (-1, 1): plane(.12, L * 2, wh, (s * (W - .06), 0, .004)); plane(W * 2, .12, wh, (0, s * (L - .06), .004))
    plane(.05, L * 2, wh, (0, 0, .004)); plane(80, 80, wood('#6e4630', '#523222', .5, (1, 9, 9), .4, .2), (0, 0, -3)); nm = mat('#dfe8f2', .7)
    for i in range(-46, 47): rod((i * .07, 0, 0), (i * .07, 0, .6), .0045, nm)
    for j in range(1, 9): rod((-W - .25, 0, j * .068), (W + .25, 0, j * .068), .0045, nm)
    box((W * 2 + .5, .05, .07), wh, (0, 0, .62), bev=.01)
    for s in (-1, 1): box((.09, .09, .75), mat('#23262e', .4), (s * (W + .25), 0, .3), bev=.02)
    def bat(c, loc, rot, k=1):
        rb = mat(c, .45, coat=.1, bump=(.15, 200)); wd = wood('#dcb274', '#c08f4e', 2, (9, 1, 9)); g = [cyl(.78, .05, wd, bev=.01), cyl(.77, .06, rb, (0, 0, .05), bev=.015), cyl(.77, .06, mat('#1b1c20', .5), (0, 0, -.05), bev=.015)]
        g += [box((.24, 1.05, .16), wd, (0, -1.15, 0), bev=.07), box((.5, .32, .075), wd, (0, -.74, 0), bev=.03), box((.25, .5, .165), mat('#a8332a', .5), (0, -1.3, 0), bev=.07)]; group(g, loc, rot, k)
    bat('#db2f27', (1.45, -3.0, 1.0), (62, 14, 24), 1.12); bat('#2f6fd0', (-1.35, 4.4, .95), (-68, 0, 160), 1.05)
    bm = mat('#ff9a2e', .4, sss=.2); ball(.17, bm, (-.35, -1.55, 1.12), seg=64)
    for i in range(1, 7): o = ball(.17 - .017 * i, bm.copy(), (-.35 - i * .16, -1.55 + i * .62, 1.12 + .13 * i - .028 * i * i), seg=32); o.active_material.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .42 - i * .055
    light((-3, -4, 6), (0, -1, 0), 560, 3, '#fff2e0'); light((4, 1, 5), (0, 0, 0), 300, 3, '#d5e4ff'); light((0, 7, 4), (0, 1, 0), 200, 4, '#cfe0ff')
    cam((-.5, -7.0, 2.7), (.05, -1.0, .52), 37, (0, -1.8, .9), 6)


def col(cards, x, y, w, step, z=0, back='#24428f', tilt=0):
    for i, c in enumerate(cards):
        o = card(*(c if isinstance(c, tuple) else ('back:' + back, None)), (x + random.uniform(-.008, .008), y - i * step, z + .012 + i * .02), (1.2, 0, random.uniform(-.8, .8) + tilt), w, back)
def slot(x, y, w, m):
    h = w * 1.4; p = [(x + a * w / 2, y + b * h / 2, .012) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4): rod(p[i], p[(i + 1) % 4], .014, m)


@scene
def freecell():
    studio(.5); random.seed(4); plane(40, 40, felt('#1f7c4c', '#18643c')); g = mat('#d9b45a', .35, .9); w = 1.0
    for i in range(4): slot(-3.6 + i * 1.12, 2.0, w, g); slot(1.25 + i * 1.12, 2.0, w, g)
    card('10', 'C', (-3.6, 2.0, .02), w=w); card('A', 'S', (1.25, 2.0, .02), w=w); card('2', 'H', (2.37, 2.0, .02), w=w); card('A', 'D', (3.49, 2.0, .02), w=w)
    for i, c in enumerate(([('K', 'S'), ('Q', 'H'), ('J', 'S')], [('9', 'D'), ('8', 'C')], [('5', 'S'), ('K', 'D'), ('4', 'H')], [('J', 'D'), ('10', 'S')], [('Q', 'C'), ('6', 'H'), ('5', 'C')], [('9', 'S'), ('8', 'H'), ('7', 'S')], [('3', 'C'), ('K', 'H')])): col(c, -3.45 + i * 1.15, .35, w, .34)
    for i, (r, s) in enumerate((('9', 'H'), ('8', 'S'), ('7', 'D'))): card(r, s, (.75 + i * .07, -1.2 - i * .4, .7 + i * .04), (24, -7, -9), 1.05)
    three((0, 0, 0), 6, .8); cam((0, -5.9, 4.7), (.05, -.05, .15), 39, (.2, -1, .6), 5)


@scene
def spider():
    world('#8fa3e8', '#1a2040', .45); random.seed(9); plane(40, 40, felt('#2a3a78', '#22305f')); w = 1.05; bk = '#7a2f86'
    for i, c in enumerate(([0, 0, ('K', 'S'), ('Q', 'S')], [0, 0, 0, ('9', 'S')], [0, ('J', 'S'), ('10', 'S'), ('9', 'S')], [0, 0, 0, ('5', 'S')], [0, 0, ('8', 'S'), ('7', 'S')], [0, 0, ('A', 'S')], [0, 0, 0, ('K', 'S')])): col(c, -3.6 + i * 1.2, .75, w, .32, back=bk)
    for i in range(4): deck(5, (-3.4 + i * .3, 2.55, .01 + i * .05), w, bk)
    for i in range(2): card('K', 'S', (2.4 + i * 1.2, 2.55, .02), w=w, back=bk)
    b = mat('#54407a', .35, coat=.5, sheen=.3, bump=(.5, 40)); h = mat('#0e0d13', .25, coat=.8); gl = mat('#ffd34d', .3, emit=.4); c = Vector((.75, -1.35, .62))
    p = [ball(.46, b, (0, .42, .06), scale=(1, 1.18, .9)), ball(.3, b, (0, -.25, 0)), ball(.135, mat('#ffffff', .1, coat=1), (-.14, -.47, .14)), ball(.135, mat('#ffffff', .1, coat=1), (.14, -.47, .14)), ball(.075, h, (-.13, -.585, .15)), ball(.075, h, (.13, -.585, .15))]
    for s in (-1, 1):
        for i, (a, l) in enumerate(((-52, 1.0), (-18, 1.05), (16, 1.08), (50, 1.15))):
            d = Vector((s * math.cos(R(a)), math.sin(R(a)), 0)); q0 = Vector((s * .2, -.16 + i * .09, .02)); q1 = q0 + d * l * .5 + Vector((0, 0, .5)); q2 = q0 + d * l * 1.12 + Vector((0, 0, -.58)); p += [rod(q0, q1, .052, b, .042), ball(.05, b, q1, seg=16), rod(q1, q2, .042, b, .016)]
    group(p, c, (0, 0, 18), 1.0)
    three((0, 0, 0), 6, .85, '#fff0e0', '#c6b8ff'); cam((0, -5.9, 4.6), (.05, -.05, .15), 39, (.5, -1, .5), 5)


@scene
def klondike():
    studio(.5); random.seed(2); plane(40, 40, felt('#12687a', '#0e5262')); bk = '#1f4fa8'; w = 1.05; g = mat('#d9b45a', .35, .9)
    deck(18, (-3.55, 2.1, .01), w, bk); card('7', 'H', (-2.3, 2.1, .02), (0, 0, 4), w, bk); card('Q', 'D', (-2.1, 2.08, .04), (0, 0, -3), w, bk)
    for i, (r, s) in enumerate((('3', 'S'), ('2', 'H'), ('A', 'C'))): card(r, s, (.15 + i * 1.18, 2.1, .02), (0, 0, random.uniform(-2, 2)), w, bk)
    slot(3.69, 2.1, w, g); D = [[('K', 'H'), ('Q', 'S'), ('J', 'H')], [0, ('8', 'C')], [0, 0, ('10', 'D')], [0, 0, 0], [0, 0, 0, ('6', 'S')], [0, 0, 0, ('4', 'D')], [0, 0, 0, 0, ('K', 'C')]]
    for i, c in enumerate(D): col(c, -3.6 + i * 1.2, .45, w, .27, back=bk)
    card('9', 'S', (.05, -.62, .55), (30, 10, 7), w * 1.1, bk); card('A', 'D', (1.95, -.95, .95), (34, -12, -12), w * 1.05, bk)
    three((0, 0, 0), 6, .8); cam((0, -5.9, 4.7), (.05, .0, .2), 39, (.2, -.6, .5), 5)


@scene
def crossword():
    studio(.5); plane(40, 40, mat('#1d6b66', .9, noise=('#175954', 30), bump=(.2, 300)))
    gm = mat('#2f827c', .8)
    for i in range(-12, 13): plane(.02, 30, gm, (i * 1.02 - .51, 0, .003)); plane(30, .02, gm, (0, i * 1.02 - .51, .003))
    def tile(ch, i, j, c='#f6e7c6', z=0, rot=(0, 0, 0), ink='#33261c'):
        o = [box((.96, .96, .34), wood(c, {'#f6e7c6': '#ecd6a8', '#ffcf5a': '#f5bd3c', '#fffaf0': '#fbf2df'}[c], 1.3, (1, 7, 7), .4, .3), bev=.07)]
        if ch: o.append(text(ch, .62, mat(ink, .5), (0, -.01, .172), depth=.006, bev=.001))
        group(o, (i * 1.02, j * 1.02, .17 + z), rot)
    for k, ch in enumerate('십자말풀이'): tile(ch, k - 2.5 + .5, 0, '#ffcf5a' if k == 2 else '#f6e7c6')
    tile('양', 0, 1); tile('', 0, -1, '#fffaf0'); tile('', 0, -2, '#fffaf0'); tile('야', 2, -1); tile('', -2, 1, '#fffaf0'); tile('', -2, -1, '#fffaf0'); tile('기', 2.0, -1.95, '#f6e7c6', .4, (16, -12, -14))
    yl = mat('#f6b92b', .3, coat=.6); a = Vector((2.35, .95, .42)); d = Vector((.72, .55, .52)).normalized(); rod(a, a + d * .1, .015, mat('#2b2b30', .4), .045); rod(a + d * .1, a + d * .42, .045, mat('#eccb98', .6), .15); rod(a + d * .42, a + d * 3.2, .15, yl); rod(a + d * 3.2, a + d * 3.45, .155, mat('#cfd3d8', .25, 1)); rod(a + d * 3.45, a + d * 3.8, .15, mat('#ee7f86', .7))
    three((0, 0, 0), 6, .8); cam((-.35, -5.2, 5.0), (.42, -.12, .1), 41, (0, 0, .3), 6)


def goban(w, n, x0=0, y0=0, th=.7):
    m = wood('#e9b765', '#d89c45', .9, (9, 1, 9), .4, .35); box((w, w, th), m, (x0, y0, -th / 2), bev=.05); g = w * .92 / (n - 1); ink = mat('#2a1a0c', .7); s = -(n - 1) / 2 * g
    for i in range(n): plane(.022, g * (n - 1), ink, (x0 + s + i * g, y0, .003)); plane(g * (n - 1), .022, ink, (x0, y0 + s + i * g, .003))
    k = 3
    for a in (k, n // 2, n - 1 - k):
        for b in (k, n // 2, n - 1 - k): cyl(.06, .004, ink, (x0 + s + a * g, y0 + s + b * g, .004), bev=0)
    return lambda i, j: (x0 + s + i * g, y0 + s + j * g), g
BS = lambda: mat('#14161b', .22, coat=.5); WS = lambda: mat('#fbfaf5', .15, coat=.8)
def stone(c, x, y, r, z=0, rot=(0, 0, 0)): return ball(r, BS() if c == 'b' else WS(), (x, y, z + r * .4), rot, (1, 1, .42))


@scene
def alkkagi():
    studio(.45); plane(40, 40, wood('#5a3420', '#3e2113', .8, (1, 9, 9)), (0, 0, -.9)); q, g = goban(6.2, 13, 0, .9); r = .36
    for x, y in ((-2.2, 2.6), (-.9, 3.0), (.6, 2.7), (2.0, 3.05), (-1.6, 1.5), (1.4, 1.5)): stone('w', x, y, r)
    for x, y in ((-2.1, -1.35), (-.2, -1.5), (2.2, -1.2)): stone('b', x, y, r)
    stone('b', .95, .2, r * 1.0); stone('w', 1.55, .62, r, .05, (-8, 14, 0)); stone('w', 3.62, .7, r, .1, (20, 50, 0))
    tr = mat('#1b1d24', .5)
    for i in range(1, 9): o = ball(r * (1 - i * .07), tr.copy(), (.95 - i * .24, .2 - i * .17, .05), scale=(1, 1, .1), seg=32); o.active_material.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .3 - i * .033
    three((0, 0, 0), 6, .85); cam((-.7, -5.2, 3.5), (.45, .45, -.05), 40, (.8, 0, .1), 5)


@scene
def omok():
    studio(.45); plane(40, 40, wood('#4d2c1b', '#341a0e', .8, (1, 9, 9)), (0, 0, -.7)); q, g = goban(6.6, 15, -.55, .5); r = g * .47
    for k in range(5): stone('b', *q(6 + k, 4 + k), r)
    for i, j in ((6, 6), (8, 5), (7, 7), (9, 6), (11, 9), (5, 3)): stone('w', *q(i, j), r)
    for i, j in ((9, 9), (7, 3)): stone('b', *q(i, j), r)
    bw = smooth_prof([(0, 0), (.55, 0), (.85, .18), (1.0, .55), (.92, .92), (.84, .98), (.78, .92), (.82, .55), (.5, .2), (0, .16)], 8)
    for c, x, y in (('b', 4.05, 1.5), ('w', 4.0, -.95)):
        lathe(bw, wood('#8a4324', '#5f2912', 1.6, (1, 1, 5), .25, .7), (x, y, -.7), seg=96); random.seed(5)
        for i in range(26): a = random.uniform(0, 6.28); d = .62 * random.random() ** .5; stone(c, x + d * math.cos(a), y + d * math.sin(a), r * .95, -.12 + random.uniform(-.05, .12), (random.uniform(-25, 25), random.uniform(-25, 25), 0))
    hl = mat('#e8452f', .4, emit=.5); 
    three((0, 0, 0), 6, .8); cam((.35, -5.3, 4.3), (.65, .05, -.1), 38, (0, 0, .1), 5)


@scene
def curling():
    world('#dcecff', '#8fb0cf', .75, ('#25507e', '#6f9cc6')); ice = mat('#eaf4fb', .1, coat=.6, noise=('#dcebf6', 2), bump=(.12, 120)); plane(40, 60, ice, (0, 10, 0)); hc = (.75, 1.5)
    for r, c, z in ((2.35, '#1f62b8', .002), (1.58, '#f4f8fb', .004), (.82, '#d63a30', .006), (.28, '#f8fbfd', .008)): cyl(r, .002, mat(c, .14, coat=.5), (*hc, z), bev=0, seg=160)
    plane(.04, 40, mat('#30455c', .3), (hc[0], 8, .009)); plane(30, .04, mat('#30455c', .3), (0, hc[1], .009))
    sp = smooth_prof([(0, .02), (.34, .02), (.42, .08), (.52, .22), (.54, .3), (.5, .4), (.4, .47), (0, .48)], 8); gr = lambda: mat('#8a8f98', .25, coat=.6, noise=('#5b606a', 30))
    def rock(c, x, y, a=20, k=1.12):
        h = mat(c, .18, coat=.9); band = lathe([(.535, .22), (.552, .24), (.552, .33), (.535, .35)], mat('#cfd4da', .4))
        group([lathe(sp, gr(), seg=96), band, cyl(.3, .05, h, (0, 0, .5), bev=.02), rod((0, -.2, .5), (0, -.17, .7), .05, h), box((.12, .56, .1), h, (0, .06, .73), bev=.045)], (x, y, .01), (0, 0, a), k)
    rock('#e2382e', -.85, -1.0, -35); rock('#f2b91d', 1.35, 1.75, 60); rock('#e2382e', .45, 2.35, 10); rock('#f2b91d', 2.55, .35, 100)
    b = Vector((.0, -.05, .1)); e = Vector((-2.6, .9, 3.2)); d = (e - b).normalized(); group([box((.95, .3, .16), mat('#1c2a44', .4), bev=.05), box((.9, .26, .08), mat('#f2c230', .8), (0, 0, -.1), bev=.03)], b + Vector((0, 0, .02)), (0, 0, 32)); rod(b, e, .055, mat('#d5382d', .25, coat=.7))
    for i in range(5): box((5, .3, 1.1), mat(('#2a5c9a', '#f0f5fa')[i % 2], .5), (-10 + i * 5, 11, .55), bev=.03)
    sun((40, 10, -30), 2.2, '#fffaf0', 12); light((-4, -3, 5), (0, 0, 0), 220, 4, '#ffffff'); cam((-.5, -4.7, 2.15), (.35, .55, .42), 39, (-.4, -.9, .4), 6)


@scene
def mines():
    studio(.5, '#eaf6ff'); plane(60, 60, mat('#2c5a34', .9), (0, 0, -.3)); N = {}
    M = ["ggggggggg", "gggf21ggg", "gg2211ggg", "g21..2fgg", "g1...12gg", "g1....1gg", "g2111.1gg", "gggg112gg", "ggggggggg"]
    cs = {'1': '#2f6fd6', '2': '#2f9148', '3': '#d63c31'}; g1 = mat('#6cc04f', .45, coat=.3); g2 = mat('#5fb045', .45, coat=.3); op = mat('#ead9b4', .75); op2 = mat('#e0cca2', .75)
    ext = 7
    for j in range(-ext, len(M) + 3):
        for i in range(-ext, 9 + ext):
            ch = M[j][i] if 0 <= j < len(M) and 0 <= i < 9 else 'g'; x = (i - 4) * .9; y = (4 - j) * .9
            if ch in 'gf': box((.86, .86, .5), (g1, g2)[(i + j) % 2], (x, y, .1), bev=.09)
            else: box((.9, .9, .2), (op, op2)[(i + j) % 2], (x, y, -.1), bev=.01)
            if ch in cs: text(ch, .7, mat(cs[ch], .4), (x, y - .02, .03), depth=.03, bev=.01)
            if ch == 'f': rod((x - .12, y, .35), (x - .12, y, 1.35), .035, mat('#f6f1e4', .4)); cyl(.17, .06, mat('#3a3f48', .4), (x - .12, y, .37), bev=.02); fl = lathe([(.36, -.03), (.36, .03)], mat('#e4382c', .4)); bpy.data.objects.remove(fl); me = bpy.data.meshes.new('f'); me.from_pydata([(0, -.03, 1.35), (0, -.03, .8), (.56, -.03, 1.08), (0, .03, 1.35), (0, .03, .8), (.56, .03, 1.08)], [], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (2, 1, 4, 5), (1, 0, 3, 4)]); fo = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(fo); put(fo, mat('#e4382c', .4), (x - .12, y, 0), (0, 0, -12), False)
    k = mat('#20232b', .18, coat=.8); mc = Vector((-.45, .05, .42)); ball(.36, k, mc)
    for a in range(0, 360, 45): v = Vector((math.cos(R(a)), 0, math.sin(R(a)))); rod(mc + v * .3, mc + v * .5, .045, k, .03)
    for v in (Vector((0, 1, 0)), Vector((0, -1, 0)), Vector((.6, -.6, .5)), Vector((-.6, -.6, .5))): v.normalize(); rod(mc + v * .3, mc + v * .5, .045, k, .03)
    three((0, 0, 0), 6, .8); cam((.35, -4.9, 4.7), (-.1, .15, .15), 38, (0, 0, .3), 6)


def person(d, loc, scale=1, rot=0):
    """quiz-people.mjs 로 뽑은 참가자 한 사람(점마다 색)"""
    import bmesh
    me = bpy.data.meshes.new('p'); me.from_pydata(d['p'], [], [d['i'][i:i + 3] for i in range(0, len(d['i']), 3)])
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for l in me.loops: ca.data[l.index].color = [x / 255 for x in d['c'][l.vertex_index]] + [1]
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00012); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=R(50))
    m = mat('#ffffff', .55, sheen=.15); nt = m.node_tree; v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; nt.links.new(v.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color'])
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); put(o, m, loc, (0, 0, rot), False); o.scale = (scale,) * 3; return o


@scene
def quiz():
    """버저를 누르는 참가자. 먼저 quiz-people.mjs 를 돌려 CARD_QUIZ 에 결과 파일을 알려 준다."""
    import json
    P = json.load(open(os.environ.get('CARD_QUIZ', '/tmp/w/people.json')))
    world('#5a4ab0', '#120f30', .55); plane(60, 60, mat('#1a1546', .12, coat=.8), (0, 0, -.02))
    cyl(3.6, .1, mat('#2b2170', .2, coat=.7), (0, 1.0, .0), bev=.03); bpy.ops.mesh.primitive_torus_add(major_radius=3.6, minor_radius=.03, major_segments=160); put(bpy.context.object, mat('#59c8ff', emit=4), (0, 1.0, .05))
    # 뒤 화면: 읽어 주는 만큼만 나온 문제
    sy = 2.3; box((5.3, .2, 2.0), mat('#0f1236', .3), (0, sy, 1.9), bev=.08); box((5.1, .05, 1.8), mat('#28309a', .3, emit=.5), (0, sy - .1, 1.9), bev=.06)
    w = mat('#ffffff', .4, emit=.75); text('세계에서', .33, w, (-1.22, sy - .16, 2.3), (90, 0, 0), .008, .003); t = text('가장 높은', .33, w, (-1.2, sy - .16, 1.92), (90, 0, 0), .008, .003)
    bpy.context.view_layer.update(); box((.045, .03, .34), mat('#ffcf3a', .3, emit=1), (-1.2 + t.dimensions.x / 2 + .09, sy - .16, 1.92), bev=.01)
    # 단상 셋과 사람
    for k, x, y, s, c in (('left', -1.22, .42, .92, '#2fa58e'), ('mid', 0, 0, 1.0, '#ffcf3a'), ('right', 1.22, .42, .92, '#e8604c')):
        top = 1.0 * s; wd = .98 * s
        box((wd, .5, top - .04), mat('#2c2a63', .3, coat=.5), (x, y - .42, (top - .04) / 2), bev=.05); box((wd + .06, .58, .06), mat(c, .3, coat=.6, emit=.25), (x, y - .42, top - .01), bev=.025)
        person(P[k], (x, y, 0), s)
    # 버저: 은색 받침 + 큰 빨간 단추
    bx, by, bz = 0, -.42, 1.02; hx, hy, hz = P['mid']['hand']
    bx, by = hx, hy + .06; bz = .99
    cyl(.235, .06, mat('#d9deea', .22, 1), (bx, by, bz + .03), bev=.015); cyl(.2, .03, mat('#20222e', .4), (bx, by, bz + .07), bev=.01)
    ball(.185, mat('#e8202a', .16, coat=1, emit=.35), (bx, by, bz + .07), scale=(1, 1, .5))
    # 말풍선과 초록 동그라미
    bb = mat('#ffffff', .35, emit=.35); ux, uz = .43, 2.02; c = [(sx * .1 + .13 * math.cos(R(a)), sz * .07 + .13 * math.sin(R(a))) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in range(a0, a0 + 91, 9)]; n = len(c)
    me = bpy.data.meshes.new('b'); me.from_pydata([(x, y, z) for y in (-.035, .035) for x, z in c], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    o = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(o); put(o, bb, (ux, -.1, uz), smooth=False); v = o.modifiers.new('b', 'BEVEL'); v.width = .015; v.segments = 3; v.limit_method = 'ANGLE'
    o = cyl(.08, .2, bb, (ux - .15, -.1, uz - .21), (0, 218, 0), bev=0, r2=0, seg=24); o.scale = (1, .34, 1)
    bpy.ops.mesh.primitive_torus_add(major_radius=.118, minor_radius=.033, major_segments=96, minor_segments=24); put(bpy.context.object, mat('#18b45c', .3, coat=.6, emit=.3), (ux, -.15, uz), (90, 0, 0))
    # 보기 고르기도 있다는 표시: 작은 A B C D
    for i, (ch, c) in enumerate((('A', '#e8483c'), ('B', '#2f7ff0'), ('C', '#25ad62'), ('D', '#f2a41c'))):
        x = (-1.08, -.7, .7, 1.08)[i]; group([box((.32, .26, .32), mat(c, .22, coat=.8), (0, 0, .16), bev=.05), text(ch, .25, mat('#ffffff', .35, emit=.35), (0, -.135, .165), (90, 0, 0), .012, .004)], (x, -.95, .74), (0, 0, x * -8), 1)
    for s in (-1, 1): light((s * 3, -3, 5), (0, 0, 1.3), 420, .5, ('#ffe2f2', '#e2f0ff')[s > 0], 50); light((s * 3, 2, 3.2), (0, .2, 1.4), 130, .8, ('#ff8ac8', '#6accff')[s > 0])
    light((0, -4.5, 2.6), (0, 0, 1.4), 130, 2, '#fff4e6'); cam((0, -5.2, 1.95), (0, 0, 1.46), 27.5, (0, -.2, 1.5), 9)


@scene
def hills():
    world('#cfe4ff', '#e8f1fa', .7, ('#4d9be4', '#dceefb')); sn = mat('#f7fbff', .6, noise=('#e4eefa', 1.2), bump=(.35, 14))
    hill = lambda x, y: .75 * math.sin(x * .62 + 2.15) + .06 * math.sin(x * 2 + y) + .10 * y * .4 - .02 * y * y * (y > 0) * 0
    terrain(26, 9, lambda x, y: hill(x, y - 2) - max(0, y - 3.2) * .55, sn, (0, -2, 0)); terrain(40, 14, lambda x, y: .8 * math.sin(x * .4) + .5 * math.sin(y * .7 + x * .2) - .9, sn, (0, 9.5, 0))
    plane(34, 34 * 208 / 1024, mat(img=A('hills/mountains.webp'), rough=1, alpha=True, emit=.45), (1, 17, 2.4), (90, 0, 0))
    for x, y, s in ((-4.6, 1.3, .8), (-3.7, 2.6, 1.0), (3.9, 1.5, .85), (4.9, 2.2, 1.05), (.6, 4.8, 1.1), (-1.6, 5.4, 1.0), (2.6, 5.6, 1.2), (-6.0, 5.2, 1.2), (6.6, 5, 1.25)): glb(A('hills/3d/pine.glb'), (x, y, (hill(x, y) - max(0, y - 1.2) * .55 if y < 2.5 else -.5) - .1), (0, 0, x * 40), s)
    glb(A('hills/3d/snowman.glb'), (3.0, .55, hill(3.0, .55) - .05), (0, 0, -15), .7)
    redm = mat('#c62f2c', .25, coat=.7); gd = mat('#e2ae45', .25, 1); br = wood('#8a5530', '#6a3c1e'); g = []
    for s in (-1, 1): g.append(tube([(-1.05, s * .34, .06), (-.6, s * .34, .0), (.2, s * .34, .0), (.8, s * .34, .02), (1.15, s * .34, .16), (1.28, s * .34, .42), (1.12, s * .34, .55)], .045, gd))
    for x in (-.6, .1, .65):
        for s in (-1, 1): g.append(rod((x, s * .34, 0), (x, s * .3, .26), .03, gd))
    g += [box((1.95, .78, .1), br, (-.02, 0, .27), bev=.03), box((1.85, .07, .36), redm, (-.05, -.4, .45), bev=.03), box((1.85, .07, .36), redm, (-.05, .4, .45), bev=.03), box((.09, .8, .62), redm, (-.98, 0, .55), (0, -10, 0), bev=.03), box((.09, .8, .42), redm, (.9, 0, .48), (0, 16, 0), bev=.03)]
    def gift(s, l, c, r): rm = mat(r, .35); return [box((s, s, s), mat(c, .45), l, bev=.03), box((s * 1.03, s * .2, s * 1.03), rm, l, bev=.01), box((s * .2, s * 1.03, s * 1.03), rm, l, bev=.01), ball(s * .14, rm, (l[0] - s * .13, l[1], l[2] + s * .58), scale=(1.4, .7, .8), seg=24), ball(s * .14, rm, (l[0] + s * .13, l[1], l[2] + s * .58), scale=(1.4, .7, .8), seg=24)]
    g += gift(.44, (-.68, -.12, .56), '#2d8f5a', '#ffd75e') + gift(.38, (-.5, .2, .52), '#e9e2cf', '#d23b30') + gift(.32, (-.62, .02, .92), '#d23b30', '#fff3d8')
    d = glb(A('hills/3d/deer.glb'), (.3, 0, .28), (0, 0, 62), 1.12); g.append(d); group(g, (-.95, -.75, .98), (0, -13, 9), 1.05)
    st = mat('#ffc62e', .25, coat=.6, emit=.25)
    def star(x, y, z, s, r):
        v = [(math.sin(i * math.pi / 5) * (s if i % 2 == 0 else s * .5), 0, math.cos(i * math.pi / 5) * (s if i % 2 == 0 else s * .5)) for i in range(10)] + [(0, -s * .32, 0), (0, s * .32, 0)]; f = [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)]
        me = bpy.data.meshes.new('s'); me.from_pydata(v, [], f); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); put(o, st, (x, y, z), (0, 0, r), False)
    for i in range(4): star(1.0 + i * .6, -.75, 2.15 - .02 * i - .1 * i * i * .55, .2, 12)
    random.seed(8); fk = mat('#ffffff', .9, emit=.5)
    for i in range(110): ball(random.uniform(.012, .03), fk, (random.uniform(-4, 4), random.uniform(-3, 2), random.uniform(-.3, 4)), seg=8)
    for i in range(46): a = random.random(); ball(random.uniform(.02, .055), fk, (-1.9 - a * 1.1 + random.uniform(-.1, .1), -.75 + random.uniform(-.35, .35), .72 - a * .25 + random.uniform(-.12, .22)), seg=10)
    sun((50, 14, -28), 3.2, '#fff1dc'); cam((.1, -6.7, 1.75), (.12, 0, 1.12), 40, (-.8, -.8, 1.2), 9)


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; a = list(S) if a == ['all'] else a
    for n in a:
        reset(); random.seed(1); S[n](); render(n, 24 if DRAFT else 128, 50 if DRAFT else 100); print('DONE', n, flush=True)
