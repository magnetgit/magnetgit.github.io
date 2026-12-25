# 눈고개 수비대: 공격 효과 그림을 코드로 그린다(밖에서 가져온 그림 없음).  쓰기: python3 _ops/snowdef/fx.py <assets/snowdef 폴더>
#   fx/flip.webp  8장씩 넘기는 그림. 줄마다 0 눈 터짐, 1 눈가루 구름, 2 얼음 조각, 3 한쪽으로 튀는 눈, 4 고리 김, 5 벤 자국, 6 물방울 튐, 7 불길, 8 번개 줄기(왼쪽에서 오른쪽), 9 세 줄 할퀸 자국
#   fx/mark.webp  바닥 자국 4칸 두 줄: 눈 튄 자국, 얼음 금, 쓸린 호(앞이 위쪽), 둥근 눌림 / 룬 고리, 물결, 녹은 웅덩이, 끌린 자국(위아래로 길게)
#   R 밝은 면(255)·그늘(0), G 조각마다 다른 값(찢어질 때 씀), A 모양
import sys, numpy as np
from PIL import Image
OUT = sys.argv[1]; C = 192; S = 2; N = C * S
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); X = (xx + .5) / N * 2 - 1; Y = 1 - (yy + .5) / N * 2
AA = 2.2 / N
rs = np.random.RandomState

def noise(seed, f):
    g = rs(seed).rand(f + 3, f + 3).astype(np.float32); u = (X + 1) / 2 * f; v = (Y + 1) / 2 * f
    i = np.floor(u).astype(int); j = np.floor(v).astype(int); a = u - i; b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b)
    return (g[j, i] * (1 - a) + g[j, i + 1] * a) * (1 - b) + (g[j + 1, i] * (1 - a) + g[j + 1, i + 1] * a) * b
def fbm(seed, f=4): return (noise(seed, f) * .5 + noise(seed + 1, f * 2) * .3 + noise(seed + 2, f * 4) * .2)

class Pic:
    def __init__(s): s.r = np.ones((N, N), np.float32); s.g = np.zeros((N, N), np.float32); s.a = np.zeros((N, N), np.float32)
    def lay(s, d, lit, tag):                       # d: 안쪽이 +인 거리
        m = np.clip(d / AA + .5, 0, 1); s.r += (lit - s.r) * m; s.g += (tag - s.g) * m; s.a = np.maximum(s.a, m)
    def lump(s, x, y, r, eat=0, ang=0, tag=.5, wob=None):
        if r < .008: return
        dx, dy = X - x, Y - y; q = np.hypot(dx, dy); d = r - q
        if wob is not None: d += (wob - .5) * r * .5
        if eat > 0:                                # 안쪽부터 비어 초승달로 남음
            e = eat * 1.9 * r; d = np.minimum(d, np.hypot(dx - np.cos(ang) * r * (1.05 - eat * .75), dy - np.sin(ang) * r * (1.05 - eat * .75)) - e * .72)
        lit = np.clip((.93 - np.hypot(dx + r * .16, dy - r * .34) / r) / .07, 0, 1); s.lay(d, lit, tag)   # 아래쪽에 초승달 그늘
    def spike(s, x, y, a, l, w, tag=.5, facet=True):    # 뾰족한 조각. (x,y)에서 a 쪽으로
        c, n = np.cos(a), np.sin(a); u = (X - x) * c + (Y - y) * n; v = -(X - x) * n + (Y - y) * c
        ww = w * np.where(u < l * .28, np.clip(u / (l * .28), 0, 1) * .6 + .4, np.clip((l - u) / (l * .72), 0, 1)); d = np.minimum(np.minimum(ww - np.abs(v), u), l - u)
        s.lay(d, (v * (1 if np.cos(a) > 0 else -1) > 0).astype(np.float32) if facet else np.ones_like(d), tag)
    def out(s): return np.stack([s.r, s.g, np.zeros_like(s.r), s.a], -1)

def ez(p, k=3): return 1 - (1 - p) ** k
def frames(row):
    F = []
    for i in range(8):
        p = i / 7; q = Pic(); R = rs(100 + row); wob = fbm(40 + row, 5)
        if row == 0:                                # 눈 터짐
            for k in range(13):
                a = k / 13 * 6.283 + R.rand() * .4; l = (.45 + R.rand() * .5) * ez(min(1, p * 1.5 + .22), 2); w = .1 * max(0, 1 - p * 1.35)
                if w > .004: q.spike(np.cos(a) * l * .35, np.sin(a) * l * .35, a, l * .8, w, R.rand(), False)
                else: R.rand()
            for k in range(26):
                a = R.rand() * 6.283; sp = (.25 + R.rand() * .55); r = (.10 + R.rand() * .15); d = sp * ez(p * .9 + .1); gr = r * (min(1, .55 + p * 1.6)) * (1 - max(0, p - .55) * 1.5)
                q.lump(np.cos(a) * d, np.sin(a) * d + p * .05, gr, max(0, p * 1.35 - .35), a + 3.14 + (R.rand() - .5), R.rand(), wob)
            for k in range(16):
                a = R.rand() * 6.283; d = (.5 + R.rand() * .45) * ez(p * .85 + .15, 2); q.lump(np.cos(a) * d, np.sin(a) * d - p * p * .12, (.018 + R.rand() * .03) * (1 - p * .8), 0, 0, R.rand())
        elif row == 1:                              # 눈가루 구름
            for k in range(15):
                a = R.rand() * 6.283; d = (.1 + R.rand() * .42) * ez(p * .85 + .15, 2); r = (.17 + R.rand() * .15) * (.5 + .6 * ez(p, 2)) * (1 - max(0, p - .7) * 1.2)
                q.lump(np.cos(a) * d * 1.15, np.sin(a) * d * .8 + p * .16 - .08, r, max(0, p * 1.25 - .3), a + 2.6 + R.rand() * .9, R.rand(), wob)
        elif row == 2:                              # 얼음 조각
            for k in range(17):
                a = k / 17 * 6.283 + R.rand() * .35; d = (.12 + R.rand() * .55) * ez(p * .9 + .1, 2.4); l = (.22 + R.rand() * .26) * (1 - p * .72); q.spike(np.cos(a) * d, np.sin(a) * d - p * p * .1, a + (R.rand() - .5) * .5 + p * (R.rand() - .5) * 2, l, l * (.14 + R.rand() * .1), R.rand())
            if p < .5:
                for k in range(8): a = k / 8 * 6.283; q.lump(np.cos(a) * .12 * (1 + p * 3), np.sin(a) * .12 * (1 + p * 3), .13 * (1 - p * 1.4), p * 1.2, a + 3.1, R.rand(), wob)
        elif row == 3:                              # 오른쪽으로 튀는 눈
            for k in range(11):
                a = (R.rand() - .5) * 1.0; d = .75 * ez(p * .8 + .1, 2) * (.4 + R.rand() * .6); l = (.35 + R.rand() * .3) * (1 - p * .75); w = .05 * (1 - p); q.spike(-.85 + np.cos(a) * d, np.sin(a) * d, a, l, w + .002, R.rand(), False)
            for k in range(24):
                a = (R.rand() - .5) * 1.25; d = (.15 + R.rand() * 1.45) * ez(p * .9 + .1, 2.2); r = (.05 + R.rand() * .11) * (min(1, .6 + p)) * (1 - max(0, p - .5) * 1.3)
                q.lump(-.85 + np.cos(a) * d, np.sin(a) * d - p * p * .1, r, max(0, p * 1.3 - .4), a + 3.14 + (R.rand() - .5), R.rand(), wob)
        elif row == 4:                              # 고리 김
            for k in range(26):
                a = k / 26 * 6.283 + R.rand() * .15; d = .22 + .62 * ez(p, 2.2); r = (.07 + R.rand() * .06) * (1 - p * .55); q.lump(np.cos(a) * d, np.sin(a) * d, r, max(0, p * 1.4 - .25), a + 3.14 + (R.rand() - .5) * .8, R.rand(), wob)
        elif row == 6:                              # 물방울 튐: 왕관처럼 솟았다가 방울로 떨어짐
            for k in range(13):
                a = .35 + k / 12 * 2.44 + (R.rand() - .5) * .2; d = (.35 + R.rand() * .5) * ez(p * .9 + .12, 2); x = np.cos(a) * d; y = np.sin(a) * d - .35 - p * p * .55; l = (.3 + R.rand() * .2) * max(0, 1 - p * 1.25)
                if l > .02: q.spike(x - np.cos(a) * l * .9, y - np.sin(a) * l * .9, a, l, .055 * (1 - p), R.rand(), False)
                q.lump(x, y, (.05 + R.rand() * .06) * (1 - p * .7), 0, 0, R.rand())
            for k in range(16):
                a = .2 + R.rand() * 2.7; d = (.4 + R.rand() * .6) * ez(p * .85 + .1, 2); q.lump(np.cos(a) * d, np.sin(a) * d - .35 - p * p * .6, (.014 + R.rand() * .03) * (1 - p * .7), 0, 0, R.rand())
            for k in range(12): a = k / 12 * 6.283; d = .15 + .4 * ez(p, 2); q.lump(np.cos(a) * d, np.sin(a) * d * .3 - .38, .11 * (1 - p) * (.7 + R.rand() * .5), max(0, p * 1.3 - .2), a + 3.14, R.rand(), wob)
        elif row == 7:                              # 불길: 붉은 겉 안에 노란 속. 위로 혀를 내밀다가 조각으로 찢어짐
            L = [(R.rand() * 6.283, R.rand(), R.rand(), R.rand(), R.rand()) for k in range(17)]; up = p * .34 - .16; sh = 1 - max(0, p - .4) * 1.35
            def at(t): return np.cos(t[0]) * (.08 + t[1] * .42) * (.55 + .6 * ez(p, 2)), np.sin(t[0]) * (.05 + t[1] * .3) * (.6 + .5 * p) + up * (1 + t[2] * .6)
            for t in L[:11]: x, y = at(t); q.spike(x, y - .05, 1.571 - x * .7 + (t[3] - .5) * .5, (.38 + t[4] * .34) * sh, .15 * sh + .001, t[4], False); 
            q.r *= 0
            for t in L: x, y = at(t); r = (.15 + t[2] * .15) * (.6 + .6 * ez(p, 2)) * sh; q.lump(x, y, r, max(0, p * 1.3 - .5), -1.2 + t[3] * .9, t[4], wob)
            q.r *= 0
            for t in L[:12]:
                x, y = at(t); r = (.12 + t[2] * .13) * (1 - p * 1.12)
                if r > .012: q.lay(r + (wob - .5) * r * .7 - np.hypot(X - x * .8, (Y - y * .8 + .05) * (.8 if t[3] > .5 else 1)), np.ones_like(X), t[4])
            for t in L: x, y = at(t); q.lump(x * 1.5, y * 1.2 + .25 + p * .4 * t[3], (.018 + t[4] * .026) * (1 - p * .8), 0, 0, t[4])
        elif row == 8:                              # 번개 줄기: 두 장마다 꺾임이 바뀌고, 끝으로 갈수록 가늘게 끊김
            V = rs(700 + i // 2); n = 9; px = np.linspace(-.97, .97, n); py = np.concatenate([[0], (V.rand(n - 2) - .5) * .5, [0]]); w = .062 * (1 - p * .72)
            def seg(x0, y0, x1, y1, w0, lit):
                dx, dy = x1 - x0, y1 - y0; u = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy), 0, 1); q.lay(w0 - np.hypot(X - x0 - u * dx, Y - y0 - u * dy), np.full_like(X, lit), .5)
            br = [(int(V.randint(1, n - 2)), (V.rand() - .5) * 1.4, .16 + V.rand() * .2) for k in range(4)]; keep = [p < .6 or V.rand() > (p - .5) * 1.3 for k in range(n)]
            for g, lit in ((1, 0.), (.45, 1.)):
                for k in range(n - 1):
                    if keep[k]: seg(px[k], py[k], px[k + 1], py[k + 1], w * g, lit)
                for k, a, l in br:
                    if keep[k]: seg(px[k], py[k], px[k] + l, py[k] + a * .35, w * g * .6, lit)
        elif row == 9:                              # 세 줄 할퀸 자국: 차례로 그어지고 끝부터 찢어짐
            for j in range(3):
                o = (j - 1) * .36; pp = min(1, max(0, p * 1.25 - j * .1)); L_ = (.86 - abs(j - 1) * .16) * ez(min(1, pp * 2.4 + .1), 2); w = (.085 - abs(j - 1) * .015) * np.sin(np.pi * min(1, pp * .88 + .14)); cv = Y - o + .13 * X * X
                t = np.clip(1 - np.abs(X) / L_, 0, 1); d = w * t ** .7 - np.abs(cv) - AA * (t <= .02) * 2
                if p > .4: d = np.minimum(d, .05 - (p - .4) * 1.5 * w - np.abs(cv) * .2 + (fbm(77 + j, 7) - .5) * .1 - (p - .4) * .06)
                q.lay(d, (cv > -.012).astype(np.float32), fbm(5 + j, 6))
            for k in range(12): x = (R.rand() - .5) * 1.5; q.lump(x * (1 + p * .15), (R.rand() - .5) * 1.1 * (1 + p * .2), (.016 + R.rand() * .026) * (1 - p * .85), 0, 0, R.rand())
        else:                                       # 벤 자국: 가늘게 생겨 벌어졌다가 끝부터 찢어짐
            L = .95 * ez(min(1, p * 2.2 + .25), 2); w = .085 * np.sin(np.pi * min(1, p * .9 + .18)); cv = Y - .12 * (1 - X * X) + .06
            t = np.clip(1 - np.abs(X) / L, 0, 1); d = w * t ** .7 - np.abs(cv) - AA * (t <= .02) * 2; hole = (np.clip(p - .35, 0, 1) * 1.5) * w * t - np.abs(cv + .01)
            d = np.minimum(d, -hole + (fbm(77, 7) - .5) * .05) if p > .35 else d; q.lay(d, (cv > -.012).astype(np.float32), fbm(5, 6))
            for k in range(14):
                x = (R.rand() - .5) * 1.7; s_ = 1 if R.rand() > .5 else -1; d = (.08 + R.rand() * .35) * ez(p, 2); q.lump(x * (1 + p * .1), s_ * d + .1 * (1 - x * x) - .06, (.016 + R.rand() * .03) * (1 - p * .85), 0, 0, R.rand())
        F.append(q.out())
    return F

def small(a, s):                                    # 번짐 없이 줄이기: 색은 알파를 곱해서
    h, w = a.shape[:2]; c = a[..., :3] * a[..., 3:]; f = lambda z: z.reshape(h // s, s, w // s, s, -1).mean((1, 3)); A = f(a[..., 3:]); K = f(c) / np.maximum(A, 1e-4)
    K = np.where(A > .004, K, [1, .5, 0]); return np.concatenate([K, A], -1)
def save(a, n): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(OUT + '/fx/' + n, quality=88, alpha_quality=92, method=6, exact=True)

save(np.concatenate([np.concatenate([small(f, S) for f in frames(r)], 1) for r in range(10)], 0), 'flip.webp')

def mark(k):
    q = Pic(); R = rs(300 + k); rr = np.hypot(X, Y); th = np.arctan2(Y, X)
    if k == 0:
        for i in range(22): a = R.rand() * 6.283; d = R.rand() ** .7 * .42; q.lump(np.cos(a) * d, np.sin(a) * d, .13 + R.rand() * .13, 0, 0, R.rand(), fbm(9, 5))
        for i in range(13): a = R.rand() * 6.283; l = .35 + R.rand() * .3; q.spike(np.cos(a) * .3, np.sin(a) * .3, a, l, .05, R.rand(), False); d = .7 + R.rand() * .22; q.lump(np.cos(a) * d, np.sin(a) * d, .02 + R.rand() * .04, 0, 0, R.rand())
    elif k == 1:
        def crack(x, y, a, l, w, dep):
            n = 5
            for i in range(n):
                b = a + (R.rand() - .5) * .9; s = l / n; q.spike(x - np.cos(b) * .02, y - np.sin(b) * .02, b, s * 1.55, w * (1 - i / n * .7), R.rand() * .4 + .6 * i / n)
                x += np.cos(b) * s; y += np.sin(b) * s
                if dep and R.rand() < .62: crack(x, y, b + (1 if R.rand() > .5 else -1) * (.6 + R.rand() * .5), l * .42, w * .55, dep - 1)
        for i in range(7): crack(0, 0, i / 7 * 6.283 + R.rand() * .5, .82, .05, 2)
    elif k == 2:                                    # 쓸린 호: 앞(+Y)으로 ±70도
        a = np.arctan2(X, Y); f = np.clip(1 - np.abs(a) / 1.25, 0, 1); w = .12 * f ** .6; d = w + (fbm(21, 9) - .5) * .09 * f - np.abs(rr - .74) - (f <= .01) * .02; q.lay(d, (rr > .75).astype(np.float32), fbm(31, 8))
        for i in range(34): b = (R.rand() - .5) * 2.3; e = .84 + R.rand() * .1; q.lump(np.sin(b) * e, np.cos(b) * e, (.02 + R.rand() * .045) * (1.1 - abs(b) * .5), 0, 0, R.rand(), None)
    elif k == 4:                                    # 룬 고리: 두 겹 고리 사이에 눈 결정 여섯, 가운데 눈꽃(실제 문자는 쓰지 않음)
        for e, w in ((.86, .022), (.56, .016)): q.lay(w - np.abs(rr - e), np.ones_like(rr), fbm(71, 6))
        for i in range(6):
            b = i / 6 * 6.283
            for z in (0, 1.5708, 3.1416, 4.7124): q.spike(np.cos(b) * .71, np.sin(b) * .71, b + z, .1 if z % 3 < .2 else .06, .035, i / 6)
            for z in (-1, 1): q.lump(np.cos(b + z * .26) * .71, np.sin(b + z * .26) * .71, .02, 0, 0, i / 6)
        for i in range(6):
            b = i / 6 * 6.283; q.spike(np.cos(b) * .06, np.sin(b) * .06, b, .4, .045, i / 6)
            for z in (-1, 1): q.spike(np.cos(b) * .26, np.sin(b) * .26, b + z * .9, .14, .025, i / 6, False)
    elif k == 5:                                    # 물결 자국: 밀린 눈이 고리로 남음
        for j, e in enumerate((.32, .58, .84)):
            w = .05 + .035 * np.sin(th * (7 + j * 4) + j) * .5 + (fbm(81 + j, 9) - .5) * .06; q.lay(w - np.abs(rr - e - .02 * np.sin(th * (9 + j * 5))), (rr > e - .005).astype(np.float32), fbm(85, 8))
    elif k == 6:                                    # 녹은 웅덩이: 가운데가 젖고 가장자리에 김이 서린 눈
        e = .62 + (fbm(91, 4) - .5) * .5; q.lay(e + .1 - rr, np.ones_like(rr), fbm(95, 7)); q.lay(e - rr, np.zeros_like(rr), fbm(95, 7))
        for i in range(5): q.lay(.05 + R.rand() * .04 - np.hypot((X - (R.rand() - .5) * .7) * .5, (Y - (R.rand() - .5) * .7) * 1.6), np.full_like(rr, .45), .9)
        for i in range(9): a = R.rand() * 6.283; d = .78 + R.rand() * .14; q.lump(np.cos(a) * d, np.sin(a) * d, .025 + R.rand() * .04, 0, 0, R.rand())
    elif k == 7:                                    # 끌린 자국
        for i in range(5):
            x = (i - 2) * .13 + (R.rand() - .5) * .04; w = .05 + (fbm(101 + i, 8) - .5) * .06; q.lay(np.minimum(w * np.clip((.92 - np.abs(Y)) * 3, 0, 1), .9 - np.abs(Y)) - np.abs(X - x - .03 * np.sin(Y * 5 + i)), (X > x).astype(np.float32), fbm(111, 9))
        for i in range(26): z = 1 if R.rand() > .5 else -1; q.lump(z * (.4 + R.rand() * .12), (R.rand() - .5) * 1.7, .03 + R.rand() * .05, 0, 0, R.rand())
    else:
        q.lay(.72 + (fbm(51, 6) - .5) * .3 - rr, np.clip((rr - .5) / .12, 0, 1), fbm(61, 7))
        for i in range(24): b = i / 24 * 6.283; e = .74 + R.rand() * .12; q.lump(np.cos(b) * e, np.sin(b) * e, .035 + R.rand() * .06, 0, 0, R.rand())
    return small(q.out(), S)
save(np.concatenate([np.concatenate([mark(k) for k in range(j, j + 4)], 1) for j in (0, 4)], 0), 'mark.webp')
