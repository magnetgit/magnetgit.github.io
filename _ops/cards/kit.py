"""첫 화면 카드 그림(3D) 만드는 공용 도구. Blender 파이썬 모듈(pip install bpy)로 돌린다. 사용법은 README.md."""
import bpy, math, os, random
from mathutils import Vector, Euler, Matrix
from PIL import Image, ImageDraw, ImageFont

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.environ.get('CARD_OUT', '/tmp/cards')
FONT = os.environ.get('CARD_FONT', '/tmp/f/package/dist/public/static/Pretendard-ExtraBold.otf')
SUITF = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
os.makedirs(OUT + '/tex', exist_ok=True)
A = lambda p: os.path.join(REPO, 'assets', p)
R = math.radians


def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    return s


def world(top='#ffffff', bot='#8899aa', power=.5, seen=None):
    """위아래 두 색 하늘. seen=(위,아래) 를 주면 카메라에 보이는 하늘은 그 색."""
    nt = bpy.context.scene.world.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputWorld')
    def grad(a, b, p):
        t = N('ShaderNodeTexCoord'); s = N('ShaderNodeSeparateXYZ'); r = N('ShaderNodeValToRGB'); g = N('ShaderNodeBackground')
        L(t.outputs['Generated'], s.inputs[0]); L(s.outputs['Z'], r.inputs[0])
        r.color_ramp.elements[0].color = lin(b); r.color_ramp.elements[0].position = 0
        r.color_ramp.elements[1].color = lin(a); r.color_ramp.elements[1].position = .55
        L(r.outputs[0], g.inputs[0]); g.inputs[1].default_value = p; return g
    g = grad(top, bot, power)
    if seen:
        h = grad(seen[0], seen[1], 1); lp = N('ShaderNodeLightPath'); mx = N('ShaderNodeMixShader')
        L(lp.outputs['Is Camera Ray'], mx.inputs[0]); L(g.outputs[0], mx.inputs[1]); L(h.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs[0])
    else: L(g.outputs[0], out.inputs[0])


def mat(col='#ffffff', rough=.5, metal=0, coat=0, img=None, emit=0, alpha=False, noise=None, bump=None, sheen=0, trans=0, scale=None, sss=0):
    """noise=(두번째 색, 크기[, 늘임(x,y,z)]) 결 무늬 · bump=(세기, 크기) 잔 요철"""
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links.new
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06
    b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Transmission Weight'].default_value = trans
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.1, .06, .04)
    if emit: b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = emit
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img, check_existing=True)
        if scale:
            c = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale
            L(c.outputs['UV'], mp.inputs[0]); L(mp.outputs[0], t.inputs[0])
        L(t.outputs[0], b.inputs['Base Color'])
        if alpha: L(t.outputs[1], b.inputs['Alpha'])
        if emit: L(t.outputs[0], b.inputs['Emission Color'])
    if noise or bump:
        c = nt.nodes.new('ShaderNodeTexCoord')
        if noise:
            mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = noise[2] if len(noise) > 2 else (1, 1, 1)
            n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = noise[1]; n.inputs['Detail'].default_value = 6
            r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68
            r.color_ramp.elements[0].color = lin(noise[0]); r.color_ramp.elements[1].color = lin(col)
            L(c.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], n.inputs[0]); L(n.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs['Base Color'])
        if bump:
            n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bump[1]; n.inputs['Detail'].default_value = 5
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump[0]; bp.inputs['Distance'].default_value = .02
            L(c.outputs['Object'], n.inputs[0]); L(n.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    return m


def wood(a='#8a5530', b='#6a3c1e', s=1.6, stretch=(1, 14, 14), rough=.38, coat=.35): return mat(a, rough, coat=coat, noise=(b, s, stretch))
def felt(a='#17694c', b='#125a40'): return mat(a, .95, noise=(b, 60), bump=(.25, 400), sheen=.25)


def put(o, m=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    o.location = loc; o.rotation_euler = [R(v) for v in rot]
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o


def box(size, m, loc=(0, 0, 0), rot=(0, 0, 0), bev=.03, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(scale=True, location=False, rotation=False)
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev, min(size) * .49); b.segments = seg; b.harden_normals = True
    return put(o, m, loc, rot, bool(bev))


def ball(r, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=None, seg=64):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=seg // 2); o = put(bpy.context.object, m, loc, rot)
    if scale: o.scale = scale
    return o


def cyl(r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), bev=.01, r2=None, seg=96):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); o = bpy.context.object
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = R(40); b.harden_normals = True
    put(o, m, loc, rot)
    return o


def rod(a, b, r, m, r2=None):
    a, b = Vector(a), Vector(b); d = b - a; o = cyl(r, d.length, m, bev=0, r2=r2, seg=32); o.location = (a + b) / 2
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o


def lathe(prof, m, loc=(0, 0, 0), rot=(0, 0, 0), seg=72, sub=0):
    v = []; f = []; uv = []; n = len(prof); z0 = min(p[1] for p in prof); z1 = max(p[1] for p in prof)
    for i in range(seg + 1):
        a = 2 * math.pi * i / seg
        for r, z in prof: v.append((r * math.cos(a), r * math.sin(a), z)); uv.append((i / seg, (z - z0) / (z1 - z0)))
    for i in range(seg):
        for j in range(n - 1): f.append((i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1))
    me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); u = me.uv_layers.new()
    for l in me.loops: u.data[l.index].uv = uv[l.vertex_index]
    o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); put(o, m, loc, rot); return o


def smooth_prof(pts, k=8):
    out = []; P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        for j in range(k):
            t = j / k; a, b, c, d = P[i - 1:i + 3]
            out.append(tuple(.5 * ((2 * b[q]) + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    out.append(tuple(pts[-1])); return [(max(0, r), z) for r, z in out]


def plane(w, h, m, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.scale = (w, h, 1); bpy.ops.object.transform_apply(scale=True, location=False, rotation=False)
    return put(o, m, loc, rot, False)


def tube(pts, r, m, closed=False):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; s = c.splines.new('NURBS' if len(pts) > 3 else 'POLY')
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_endpoint_u = not closed; s.use_cyclic_u = closed; s.order_u = 4
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o


def text(t, size, m, loc=(0, 0, 0), rot=(0, 0, 0), depth=.02, bev=.004):
    c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.size = size; c.font = bpy.data.fonts.load(FONT, check_existing=True); c.align_x = 'CENTER'; c.align_y = 'CENTER'
    c.extrude = depth; c.bevel_depth = bev; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(m)
    o.location = loc; o.rotation_euler = [R(v) for v in rot]; return o


def group(objs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = [R(v) for v in rot]; e.scale = (scale,) * 3; return e


def glb(path, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in old]
    return group([o for o in new if o.parent is None], loc, rot, scale)


def light(loc, target, power, size=2, col='#ffffff', spot=None):
    d = bpy.data.lights.new('l', 'SPOT' if spot else 'AREA'); d.energy = power; d.color = lin(col)[:3]
    if spot: d.spot_size = R(spot); d.spot_blend = .5; d.shadow_soft_size = size
    else: d.size = size
    o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o


def sun(rot, power, col='#fff3e0', soft=3):
    d = bpy.data.lights.new('s', 'SUN'); d.energy = power; d.angle = R(soft); d.color = lin(col)[:3]; o = bpy.data.objects.new('s', d)
    bpy.context.collection.objects.link(o); o.rotation_euler = [R(v) for v in rot]; return o


def cam(loc, target, fov=32, focus=None, fstop=None, roll=0):
    c = bpy.data.cameras.new('c'); c.angle = 2 * math.atan(1.5 * math.tan(R(fov) / 2)); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = loc
    q = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y'); o.rotation_euler = (q.to_matrix() @ Matrix.Rotation(R(roll), 3, 'Z')).to_euler()
    if fstop: c.dof.use_dof = True; c.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length; c.dof.aperture_fstop = fstop
    bpy.context.scene.camera = o; return o


def render(name, spp=160, scale=100, expo=.2):
    s = bpy.context.scene; s.render.resolution_x = 900; s.render.resolution_y = 480; s.render.resolution_percentage = scale
    s.cycles.samples = spp; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02; s.cycles.use_denoising = True
    s.cycles.max_bounces = 8; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; s.cycles.sample_clamp_indirect = 4
    s.view_settings.exposure = expo; s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)


# ---------- 여러 카드에서 같이 쓰는 물건 ----------
def die(top, front, right, s=1, loc=(0, 0, 0), rot=(0, 0, 0), body='#fbf5e6', pip='#1c2230', one='#cf3527'):
    """위·앞(-Y)·오른쪽(+X) 눈을 정해 주는 주사위"""
    o = [box((1, 1, 1), mat(body, .22, coat=.6), bev=.13, seg=6)]; P = mat(pip, .35); O = mat(one, .35); d = .25
    pos = {1: [(0, 0)], 2: [(-d, -d), (d, d)], 3: [(-d, -d), (0, 0), (d, d)], 4: [(-d, -d), (d, -d), (-d, d), (d, d)], 5: [(-d, -d), (d, -d), (-d, d), (d, d), (0, 0)], 6: [(-d, -d), (d, -d), (-d, 0), (d, 0), (-d, d), (d, d)]}
    for n, f in ((top, 'z'), (front, 'y'), (right, 'x')):
        for a, b in pos[n]:
            q = .13 if n == 1 else .092; l, sc = {'z': ((a, b, .5), (1, 1, .12)), 'y': ((a, -.5, b), (1, .12, 1)), 'x': ((.5, a, b), (.12, 1, 1))}[f]
            o.append(ball(q, O if n == 1 else P, l, scale=sc, seg=32))
    return group(o, loc, rot, s)


RED = '#c8322b'; BLK = '#1b1f2a'
def card_png(rank, suit=None):
    """suit: S H D C · rank 'back:<색>' 은 뒷면 · 'JOKER'"""
    p = f'{OUT}/tex/card_{rank.replace(":", "_").replace("#", "")}{suit or ""}.png'
    W, H = 500, 700; im = Image.new('RGB', (W, H), '#fdfaf2'); d = ImageDraw.Draw(im); F = lambda s, f=FONT: ImageFont.truetype(f, s)
    if rank.startswith('back'):
        c = rank.split(':')[1]; d.rounded_rectangle((26, 26, W - 26, H - 26), 26, fill=c); hi = tuple(min(255, int(int(c[i:i + 2], 16) * 1.0 + 38)) for i in (1, 3, 5))
        for y in range(56, H - 40, 42):
            for x in range(56 + (y // 42 % 2) * 21, W - 40, 42): d.polygon([(x, y - 14), (x + 14, y), (x, y + 14), (x - 14, y)], fill=hi)
        d.rounded_rectangle((40, 40, W - 40, H - 40), 20, outline='#fdfaf2', width=6)
    elif rank == 'JOKER':
        cx, cy = W / 2, H / 2; pts = [(cx + math.sin(i * math.pi / 5) * (170 if i % 2 == 0 else 72), cy - math.cos(i * math.pi / 5) * (170 if i % 2 == 0 else 72)) for i in range(10)]
        d.polygon(pts, fill=RED); f = F(74)
        for i, ch in enumerate('JOKER'): d.text((62, 66 + i * 66), ch, font=f, fill=RED, anchor='mm')
        r = im.rotate(180); im.paste(r.crop((W - 110, H - 380, W, H)), (W - 110, H - 380))
    else:
        c = RED if suit in 'HD' else BLK; g = {'S': '♠', 'H': '♥', 'D': '♦', 'C': '♣'}[suit]
        d.text((82, 92), rank, font=F(150 if len(rank) < 2 else 122), fill=c, anchor='mm'); d.text((82, 214), g, font=F(118, SUITF), fill=c, anchor='mm')
        r = im.rotate(180); im.paste(r.crop((W - 160, H - 290, W, H)), (W - 160, H - 290)); d.text((W / 2, H / 2 + 6), g, font=F(330, SUITF), fill=c, anchor='mm')
    im.save(p); return p


def card(rank, suit=None, loc=(0, 0, 0), rot=(0, 0, 0), w=1, back='#24428f', bend=0):
    """앞면이 +Z 인 카드 한 장"""
    h = w * 1.4; r = w * .07; t = w * .008; pts = []; nx = 14
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        pts += [(cx + r * math.cos(R(a0 + i * 11.25)), cy + r * math.sin(R(a0 + i * 11.25))) for i in range(9)]
    import bmesh
    me = bpy.data.meshes.new('card'); bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
    if bend:
        for i in range(1, nx): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(-w / 2 + w * i / nx, 0, 0), plane_no=(1, 0, 0))
        for v in bm.verts: v.co.z = bend * (v.co.x / w * 2) ** 2 * w
    bm.normal_update(); uv = bm.loops.layers.uv.new()
    for fc in bm.faces:
        if fc.normal.z < 0: fc.normal_flip()
        for l in fc.loops: l[uv].uv = (l.vert.co.x / w + .5, l.vert.co.y / h + .5)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('card', me); bpy.context.collection.objects.link(o)
    fm = mat(img=card_png(rank, suit), rough=.6); bmt = mat(img=card_png('back:' + back), rough=.6)
    me.materials.append(fm); me.materials.append(bmt); me.materials.append(mat('#f3eddd', .6))
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = t; s.offset = -1; s.material_offset = 1; s.material_offset_rim = 2
    o.location = loc; o.rotation_euler = [R(v) for v in rot]; return o


def deck(n, loc, w=1, back='#24428f', rot=0):
    for i in range(n): card('back:' + back, None, (loc[0] + random.uniform(-.006, .006), loc[1] + random.uniform(-.006, .006), loc[2] + i * w * .012), (0, 0, rot + random.uniform(-.8, .8)), w, back)
