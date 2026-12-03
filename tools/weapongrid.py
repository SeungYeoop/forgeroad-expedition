# 무기 아이템 18종 손에 든 그림 (B 묵직하게 · 손으로 찍은 칸) → src/forge/weapongrid.js
#   forgeroad-web 루트에서 실행. 칸 글자 = weaponart.js PAL (고정 재질 색). '.' 빈칸, 외곽선은 그릴 때 자동
import io, json, math

def grid(w, h): return [['.'] * w for _ in range(h)]
def put(G, x, y, c):
    if 0 <= y < len(G) and 0 <= x < len(G[0]): G[y][x] = c
def get(G, x, y):
    return G[y][x] if 0 <= y < len(G) and 0 <= x < len(G[0]) else '.'
def text(G, x0, y0, rows):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c not in ' .': put(G, x0 + i, y0 + j, c)
def hrun(G, x0, x1, y, c):
    for x in range(x0, x1 + 1): put(G, x, y, c)
def vrun(G, x, y0, y1, c):
    for y in range(y0, y1 + 1): put(G, x, y, c)
def hsh(x, y, k=0):
    v = (x * 374761393 + y * 668265263 + k * 1274126177) & 0xffffffff
    v = ((v ^ (v >> 13)) * 1274126177) & 0xffffffff
    return ((v ^ (v >> 16)) & 0xffffffff) / 4294967296
def wrap(G, x0, x1, y0, y1, P='abcd'):
    # 감개: 비스듬한 띠 (위 밝음 · 아래 어둠)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            band = (x + (y - y0)) % 2
            if y == y0: c = P[0] if band else P[1]
            elif y == y1: c = P[2] if band else P[3]
            else: c = P[1] if band else P[2]
            put(G, x, y, c)
def haft(G, x0, x1, y0, y1, P='efbc', k=1):
    # 나무 자루: 위 밝음 · 결 · 아래 그늘
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            if y == y0: c = P[0] if hsh(x, y, k) > 0.18 else P[1]
            elif y == y1: c = P[3] if hsh(x, y, k) > 0.3 else 'd'
            else: c = P[1] if hsh(x, y, k) > 0.22 else P[2]
            put(G, x, y, c)
def blade(G, x0, cy, rows, ends, fuller=None, k=1, dark=('4', '5')):
    top = cy - len(rows) // 2
    for j, c in enumerate(rows): hrun(G, x0, ends[j], top + j, c)
    if fuller:
        fx0, fx1, fr = fuller
        for x in range(fx0, fx1 + 1):
            for j in fr:
                put(G, x, top + j, dark[1] if (x + j * 2 + int(hsh(x // 2, j, k) * 2)) % 4 < 2 else dark[0])
def disc(G, cx, cy, r, f):
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            d = math.hypot(x - cx, y - cy)
            if d <= r:
                c = f(x, y, d)
                if c: put(G, x, y, c)
def emit(G, hand, **kw):
    return {"rows": [''.join(r) for r in G], "hand": hand, **kw}

W = {}

# ═ W01 장검 34×13 — 다섯 마디 청동 머리 · 가죽 감개 · 굽은 날밑 · 무늬 용접 홈 (사용자가 고른 B 시안)
G = grid(34, 13)
text(G, 1, 1, [
    "..........xy",
    "..x.......yz",
    ".xyx......yz",
    ".yzy......yz",
    "xyzz......yz",
    ".yzy......yz",
    ".zyz......yz",
    "..z.......yz",
    "..........zz",
])
wrap(G, 5, 10, 5, 7)
vrun(G, 5, 5, 7, 'y'); put(G, 5, 5, 'x')
blade(G, 13, 6, ['1', '2', '3', '3', '2'], [28, 30, 32, 30, 28], fuller=(14, 26, [1, 2, 3]), k=3)
put(G, 13, 4, '2'); put(G, 13, 8, '3')
for x in (18, 26): put(G, x, 4, 'W')
put(G, 31, 6, '1'); put(G, 32, 6, 'W')
for x in range(15, 29, 5): put(G, x, 8, '1')
W['W01'] = emit(G, [8, 6])

# ═ W02 대검 50×17 — 원반 머리 · 붉은 가죽 두 손 자루와 쇠테 · 칼끝 쪽으로 굽은 큰 날밑 · 리카소 · 7줄 날
def greatsword(G, steel=('1', '2', '3', '4', '5', 'W'), grip='RrqR', guard=('x', 'y', 'z'), vein=None):
    s1, s2, s3, s4, s5, sw = steel
    gx, gy, gz = guard
    text(G, 1, 5, [".%s%s" % (gx, gy), "%s%s%s" % (gx, gy, gz), "%s%s%s" % (gy, gx, gz), "%s%s%s" % (gy, gz, gz), ".%s%s" % (gz, gz)])
    put(G, 2, 4, gy); put(G, 2, 10, gz)
    wrap(G, 4, 14, 7, 9, grip)
    vrun(G, 9, 7, 9, gy); put(G, 9, 7, gx); vrun(G, 4, 7, 9, gz)
    vrun(G, 15, 3, 13, gy); put(G, 15, 3, gx); put(G, 15, 4, gx)
    vrun(G, 16, 2, 14, gz); put(G, 16, 2, gy)
    for (x, y) in [(17, 1), (18, 0 + 1)]: pass
    put(G, 17, 1, gy); put(G, 17, 2, gz); put(G, 17, 14, gz); put(G, 17, 15, gz); put(G, 18, 1, gz); put(G, 18, 15, gz)
    for x in range(17, 20):
        put(G, x, 6, s1); vrun(G, x, 7, 9, s2); put(G, x, 10, s3)
    blade(G, 20, 8, [s1, s1, s2, s3, s3, s3, s2], [42, 44, 45, 47, 45, 44, 42], fuller=(21, 39, [2, 3, 4]), k=7, dark=(s4, s5))
    put(G, 46, 8, s1); put(G, 47, 8, sw)
    for x in (24, 33, 41): put(G, x, 5, sw)
    for x in range(22, 42, 6): put(G, x, 11, s1)
G = grid(50, 17); greatsword(G); W['W02'] = emit(G, [6, 8])

# ═ W03 쌍단검(색스) 24×11 — 사슴뿔 자루 · 청동 고리 · 꺾인 등, 아래가 날
G = grid(24, 11)
vrun(G, 1, 4, 6, 'y'); put(G, 1, 4, 'x')
for x in range(2, 7):
    put(G, x, 4, 'k'); put(G, x, 5, 'l' if x % 2 else 'k'); put(G, x, 6, 'm')
put(G, 4, 5, 'm')
vrun(G, 7, 3, 7, 'y'); put(G, 7, 3, 'x'); vrun(G, 8, 3, 7, 'z')
for y, (c, e) in {3: ('1', 15), 4: ('2', 17), 5: ('3', 19), 6: ('2', 20), 7: ('W', 21)}.items(): hrun(G, 9, e, y, c)
hrun(G, 10, 14, 4, '4'); put(G, 12, 4, '5')
hrun(G, 9, 20, 7, '1')
for x in (11, 15, 19): put(G, x, 7, 'W')
put(G, 16, 4, '1'); put(G, 18, 5, '2'); put(G, 21, 7, 'W')
W['W03'] = emit(G, [4, 5])

# ═ W04 레이피어 54×13 — 청동 공 머리 · 철사 감은 자루 · 손등 고리와 긴 가로 날밑 · 날 밑동 고리 · 가늘고 긴 찌르기 날
G = grid(54, 13)
text(G, 1, 5, [".xy", "xyz", ".zz"])
for x in range(4, 12):
    put(G, x, 5, '2' if x % 2 else 'b'); put(G, x, 6, 'b' if x % 2 else '3'); put(G, x, 7, '3' if x % 2 else 'c')
# 손등 고리: 날밑에서 자루 위로 둥글게 넘어 머리까지
for (x, y) in [(12, 3), (11, 2), (10, 2), (9, 2), (8, 2), (7, 2), (6, 2), (5, 3), (4, 3), (3, 4)]: put(G, x, y, 'y')
for (x, y) in [(11, 1), (8, 1)]: put(G, x, y, 'x')
# 가로 날밑 (위아래로 길게, 끝에 공)
vrun(G, 12, 2, 10, 'y'); vrun(G, 13, 3, 9, 'z'); put(G, 12, 1, 'x'); put(G, 12, 11, 'z'); put(G, 13, 11, 'z')
# 날 밑동 고리 (pas d'âne)
for (x, y) in [(14, 4), (15, 3), (16, 3), (17, 4), (14, 8), (15, 9), (16, 9), (17, 8)]: put(G, x, y, 'y')
put(G, 15, 3, 'x')
# 날: 2줄 → 끝 1줄
hrun(G, 14, 38, 5, '1'); hrun(G, 14, 38, 6, '2'); hrun(G, 14, 30, 7, '3')
hrun(G, 39, 50, 6, '1'); hrun(G, 39, 46, 5, '2')
for x in (20, 29, 37, 45): put(G, x, 5 if x < 39 else 6, 'W')
put(G, 51, 6, 'W')
W['W04'] = emit(G, [10, 6])

# ═ W05 창 58×11 — 쇠 물미 · 물푸레 자루 · 감개 · 소켓 청동 테 · 잎 모양 촉 · 붉은 술
G = grid(58, 11)
vrun(G, 1, 4, 6, '3'); put(G, 1, 4, '2'); vrun(G, 2, 4, 6, '4')
haft(G, 3, 41, 4, 6, k=5)
wrap(G, 13, 21, 4, 6)
for x in range(40, 46):
    w = 1 if x < 43 else 2
    for y in range(5 - w, 6 + w): put(G, x, y, '1' if y == 5 - w else ('3' if y == 5 + w else '2'))
vrun(G, 41, 3, 7, 'y'); put(G, 41, 3, 'x'); vrun(G, 44, 2, 8, 'y'); put(G, 44, 2, 'x'); put(G, 44, 8, 'z')
for x in range(46, 57):
    hw = 1.5 + (x - 46) * 0.9 if x <= 49 else 4.2 * (1 - (x - 49) / 8.2)
    top, bot = round(5.5 - hw), round(5.5 + hw) - 1
    for y in range(top, bot + 1):
        c = '1' if y < 5 else ('3' if y > 5 else '2')
        if y == top: c = '1'
        if y == bot: c = '3'
        if y == 5: c = 'W' if x > 47 and x % 3 == 0 else '1'
        put(G, x, y, c)
put(G, 56, 5, 'W')
put(G, 43, 8, 'R'); put(G, 42, 9, 'r'); put(G, 43, 9, 'R'); put(G, 44, 9, 'r'); put(G, 42, 10, 'q'); put(G, 44, 10, 'q')
W['W05'] = emit(G, [17, 5])

# ═ W06 전투도끼(데인 도끼) 54×24 — 긴 물푸레 자루 · 쇠 물미 · 붉은 감개 · 자루 끝의 쇠 눈(소켓)에서
#   자루와 직각으로 아래로 내려오는 수염 도끼날: 앞선은 거의 곧게, 뒷선은 손 쪽으로 오목하게 휘어 수염이 뒤로 걸림.
#   날 선은 아래 가장자리(자루와 나란함) — 내려칠 때 먼저 닿는 쪽
G = grid(54, 24)
vrun(G, 1, 11, 12, '3'); put(G, 1, 11, '2'); vrun(G, 2, 11, 12, '4')
haft(G, 3, 49, 11, 12, k=11)
wrap(G, 4, 11, 11, 12)
wrap(G, 36, 41, 11, 12, 'RrqR')
# 쇠 눈: 자루를 감싸고 위로 조금 솟음
for x in range(44, 49):
    vrun(G, x, 9, 14, '3'); put(G, x, 9, '1'); put(G, x, 10, '2'); put(G, x, 14, '4')
put(G, 49, 10, '3'); put(G, 49, 13, '4'); put(G, 43, 10, '4'); put(G, 43, 13, '4')
# 날: 줄마다 [뒤 x, 앞 x] — 아래로 갈수록 뒤(손 쪽)로 넓어짐
rows = {15: (44, 48), 16: (43, 49), 17: (42, 49), 18: (41, 50), 19: (39, 50), 20: (37, 51), 21: (35, 51)}
for y, (x0, x1) in rows.items():
    for x in range(x0, x1 + 1):
        c = '2' if y < 18 else '3'
        if x == x1: c = '1'
        if x == x0: c = '4'
        if y == 20: c = '1' if x > x0 else '4'
        if y == 21: c = 'W' if x % 4 == 1 else '1'
        put(G, x, y, c)
put(G, 34, 21, '3')
# 단조 결 · 날 뒤 그늘
for (x, y) in [(46, 16), (47, 17), (45, 18), (46, 19)]: put(G, x, y, '4')
W['W06'] = emit(G, [8, 11])

# ═ W07 전투망치 36×21 — 쇠 끝 · 감개 자루 · 랑게 쇠띠 · 깎은 모서리 머리 · 쇠 테 둘 · 청동 매듭 · 리벳 · 닳은 치는 면
G = grid(36, 21)
vrun(G, 1, 9, 11, '3'); put(G, 1, 9, '2'); vrun(G, 2, 9, 11, '4')
haft(G, 3, 24, 9, 11, k=2)
wrap(G, 3, 11, 9, 11)
hrun(G, 19, 24, 8, '2'); hrun(G, 19, 24, 12, '3'); put(G, 19, 8, '1')
for x in range(24, 34):
    for y in range(2, 19):
        if x in (24, 33) and y in (2, 18): continue
        c = '2'
        if y <= 3: c = '1'
        if y == 2: c = 'W' if x in (27, 30) else '1'
        if y >= 17: c = '4'
        if y == 16: c = '3'
        if x == 24: c = '4' if y > 3 else '3'
        if x == 33: c = '1' if 3 < y < 16 else '3'
        put(G, x, y, c)
vrun(G, 25, 2, 18, '3'); put(G, 25, 2, '1'); vrun(G, 32, 2, 18, '3'); put(G, 32, 2, '1')
text(G, 26, 6, ["..x...", ".y.y..", "y.x.y.", ".y.y..", "..z..."])
for (x, y) in [(26, 4), (30, 4), (26, 14), (30, 14)]: put(G, x, y, '1'); put(G, x + 1, y + 1, '4')
vrun(G, 34, 4, 15, '2'); put(G, 34, 6, 'W'); put(G, 34, 10, '1'); put(G, 34, 13, 'W')
W['W07'] = emit(G, [6, 10])

# ═ W08 대낫 43×29 — 자루 · 손잡이 나무못 · 끝 감개 · 청동 고정쇠 · 넓게 휜 날(등 어둠 · 안쪽 날 빛)
def scythe_blade(G, x0, y0, span, rise, thick, P=('4', '3', '2', '1', 'W')):
    # 자루 끝(x0, y0)에서 위로 솟아 손 쪽으로 휘는 날 — 끝은 자루보다 한참 위에 떠 있다
    def cy(x):
        t = (x0 - x) / span
        return y0 - rise * math.sin(min(1, t * 1.25) * math.pi / 2) + 2.5 * t ** 3
    for x in range(x0, x0 - span, -1):
        t = (x0 - x) / span
        o = max(1.0, thick * (1 - t) ** 1.3 + 0.6)
        ya, yb = cy(x), cy(x - 1)
        top = round(min(ya, yb) - o / 2)
        bot = max(top, round(max(ya, yb) + o / 2) - 1)
        for y in range(top, bot + 1):
            c = P[0] if y == top else (P[4] if y == bot and x % 4 == 0 else (P[3] if y == bot else (P[2] if y == bot - 1 else P[1])))
            put(G, x, y, c)
G = grid(43, 29)
haft(G, 1, 36, 21, 23, k=4)
wrap(G, 1, 6, 21, 23)
vrun(G, 15, 17, 20, 'e'); vrun(G, 16, 17, 20, 'b'); put(G, 15, 17, 'e')
vrun(G, 34, 19, 24, 'y'); put(G, 34, 19, 'x'); vrun(G, 35, 19, 24, 'z'); vrun(G, 36, 20, 24, '3')
put(G, 34, 21, 'x'); put(G, 35, 22, '4')
scythe_blade(G, 37, 19, 26, 15, 6.5)
W['W08'] = emit(G, [7, 22])

# ═ W09 채찍 50×11 — 청동 끝 · 땋은 가죽 자루 · 굵다가 가늘어지는 물결 가죽끈 · 끝 술
G = grid(50, 11)
text(G, 1, 3, ["xy", "yz", "yz", "yz", "zz"])
for x in range(3, 12):
    for y in (4, 5, 6):
        put(G, x, y, 'abc'[(x + y) % 3] if y < 6 else 'bcd'[(x + y) % 3])
vrun(G, 12, 4, 6, 'y'); put(G, 12, 4, 'x')
for x in range(13, 47):
    y = 5 + round(1.8 * math.sin((x - 13) / 5.2))
    th = 2 if x < 30 else 1
    put(G, x, y, 'a' if th == 2 else 'b')
    if th == 2: put(G, x, y + 1, 'c')
    yn = 5 + round(1.8 * math.sin((x - 12) / 5.2))
    if abs(yn - y) > 1: put(G, x, (y + yn) // 2, 'b')
put(G, 47, 5 + round(1.8 * math.sin(34 / 5.2)), 'l'); put(G, 48, 5 + round(1.8 * math.sin(35 / 5.2)), 'k')
W['W09'] = emit(G, [7, 5])

# ═ W10 건틀릿 18×17 — 벌어진 가죽 팔목과 청동 테 · 겹친 손등 판(판 이음마다 빛) · 손가락 마디 판 넷 · 엄지 판 · 징
G = grid(18, 17)
for x in range(1, 5):
    t, b = 3 - (x == 1), 13 + (x == 1)
    for y in range(t, b + 1):
        put(G, x, y, 'a' if y <= t + 1 else ('c' if y >= b - 1 else 'b'))
vrun(G, 4, 3, 13, 'y'); put(G, 4, 3, 'x')
for x in range(5, 11):
    t = 3 + (x in (5, 10))
    for y in range(t, 12):
        c = '1' if y <= t + 1 else ('2' if y < 7 else ('3' if y < 10 else '4'))
        put(G, x, y, c)
for x in (7, 9):
    vrun(G, x, 4, 11, '4'); put(G, x, 3, '2'); put(G, x + 1, 4, 'W' if x == 7 else '1')
for k in range(4):
    y0 = 4 + 2 * k
    for x in range(11, 15):
        if x == 14 and k in (0, 3): continue
        put(G, x, y0, '1' if x == 11 else '2'); put(G, x, y0 + 1, '3' if x < 14 else '4')
    put(G, 15, y0 + 1, '4') if k in (1, 2) else None
    put(G, 11, y0, 'W' if k == 1 else '1')
for x in range(8, 13): put(G, x, 12, '2'); put(G, x, 13, '4')
put(G, 12, 12, '3')
put(G, 6, 6, 'x'); put(G, 6, 9, 'y')
W['W10'] = emit(G, [6, 8])

# ═ W11 장궁 15×41 — 주목(밝은 속 · 짙은 겉) · 뿔 끝 · 가죽 손잡이 · 시위
def bow(G, h, P=('e', 'a', 'b'), tip=('k', 'm'), grip='abcd', string='s', feather=None):
    mid = (h - 1) / 2
    for y in range(2, h - 2):
        v = (y - mid) / (mid - 2)
        x = round(3 + (1 - v * v) * 7)
        th = 3 if abs(v) < 0.35 else 2 if abs(v) < 0.75 else 1
        put(G, x, y, P[0])
        if th > 1: put(G, x + 1, y, P[1] if y % 5 else P[2])
        if th > 2: put(G, x + 2, y, P[2])
    put(G, 3, 2, tip[0]); put(G, 3, 3, tip[1]); put(G, 4, 3, tip[1]); put(G, 3, h - 3, tip[0]); put(G, 3, h - 4, tip[1]); put(G, 4, h - 4, tip[1])
    c = int(mid)
    for y in range(c - 3, c + 4):
        put(G, 10, y, grip[0] if y % 2 else grip[1]); put(G, 11, y, grip[1] if y % 2 else grip[2]); put(G, 12, y, grip[2] if y % 2 else grip[3])
    vrun(G, 2, 3, h - 4, string)
    if feather:
        for (x, y) in [(4, 1), (5, 2), (5, 1), (4, h - 2), (5, h - 3), (5, h - 2)]: put(G, x, y, feather)
G = grid(15, 41); bow(G, 41); W['W11'] = emit(G, [11, 20], bow=True)

# ═ W12 석궁 28×19 — 뒤가 넓은 개머리 · 쇠 방아쇠 · 쇠테 · 앞으로 휜 쇠 활 · 시위 · 볼트(깃 + 촉)
G = grid(28, 19)
for x in range(1, 21):
    y0 = 7 if x < 6 else 8
    y1 = max(12 - (x - 1) // 2 if x < 6 else 10, 10)
    for y in range(y0, y1 + 1):
        put(G, x, y, 'e' if y == y0 else ('d' if y == y1 else ('a' if (x + y) % 6 else 'b')))
put(G, 6, 11, '2'); put(G, 6, 12, '3'); put(G, 5, 13, '3'); put(G, 7, 13, '4'); vrun(G, 8, 11, 12, '3')
vrun(G, 19, 6, 12, '3'); vrun(G, 20, 6, 12, '2'); put(G, 20, 6, '1')
for (x, y) in [(21, 9), (21, 8), (21, 10), (21, 7), (21, 11), (20, 5), (20, 13), (20, 4), (20, 14), (19, 3), (19, 15), (19, 2), (19, 16), (18, 1), (18, 17)]:
    put(G, x, y, '1' if y < 9 else '2')
put(G, 22, 8, '3'); put(G, 22, 9, '2'); put(G, 22, 10, '3'); put(G, 17, 1, '3'); put(G, 17, 17, '4')
pts = lambda a, b: [(round(a[0] + (b[0] - a[0]) * k / 10), round(a[1] + (b[1] - a[1]) * k / 10)) for k in range(11)]
for (x, y) in pts((17, 2), (10, 8)) + pts((17, 16), (10, 10)):
    if get(G, x, y) == '.': put(G, x, y, 's')
hrun(G, 11, 24, 8, 'f'); put(G, 11, 7, 'R'); put(G, 12, 7, 'r'); put(G, 25, 8, '1'); put(G, 26, 8, 'W')
W['W12'] = emit(G, [7, 9])

# ═ W13 차크람 19×19 — 날 선 쇠 고리(바깥 날 빛 · 안쪽 그늘) · 톱니 여덟 · 쥐는 곳 가죽 감개
G = grid(19, 19)
def ring_px(x, y, d):
    if d < 4.6: return None
    a = math.atan2(y - 9, x - 9)
    lit = math.cos(a + 2.3)  # 왼쪽 위가 밝다
    if d > 7.2: return 'W' if lit > 0.75 else ('1' if lit > 0 else '3')
    if d > 5.8: return '2' if lit > 0 else '4'
    return '3' if lit > 0 else '5'
disc(G, 9, 9, 8.2, ring_px)
for i in range(8):
    a = i * math.pi / 4 + 0.3
    put(G, round(9 + math.cos(a) * 8.9), round(9 + math.sin(a) * 8.9), '1' if math.cos(a + 2.3) > 0 else '3')
for y in range(7, 12): put(G, 4, y, 'b' if y % 2 else 'c'); put(G, 5, y, 'a' if y % 2 else 'b')
put(G, 4, 6, 'y'); put(G, 4, 12, 'z')
W['W13'] = emit(G, [4, 9])

# ═ W14 지팡이 40×15 — 쇠 물미 · 비틀린 자루와 옹이 · 감개 · 쇠 바구니 머리 + 보랏빛 마력 구슬 · 매단 부적
G = grid(40, 15)
vrun(G, 1, 6, 8, '3'); put(G, 1, 6, '2'); vrun(G, 2, 6, 8, '4')
for x in range(3, 30):
    for y in (6, 7, 8):
        c = 'e' if y == 6 else ('a' if y == 7 else 'b')
        if (x + y * 2) % 6 == 0: c = 'c' if y > 6 else 'b'
        put(G, x, y, c)
put(G, 12, 5, 'a'); put(G, 20, 9, 'b'); put(G, 25, 5, 'a')
wrap(G, 8, 14, 6, 8)
vrun(G, 29, 5, 9, '2'); put(G, 29, 5, '1'); vrun(G, 30, 4, 10, '3'); put(G, 30, 4, '1')
for (x, y, c) in [(31, 3, '2'), (32, 2, '1'), (33, 2, '2'), (34, 2, '2'), (35, 2, '3'), (36, 3, '3'), (37, 4, '3'), (38, 5, '4'),
                  (31, 11, '3'), (32, 12, '3'), (33, 12, '4'), (34, 12, '4'), (35, 12, '4'), (36, 11, '4'), (37, 10, '4'), (38, 9, '5')]:
    put(G, x, y, c)
for y in range(3, 12):
    for x in range(31, 39):
        d = math.hypot(x - 34.5, y - 7)
        if d <= 3.6 and get(G, x, y) == '.': put(G, x, y, 'P' if d < 1.4 else ('p' if d < 2.6 else 'j'))
put(G, 33, 5, 'k')
put(G, 28, 10, '2'); put(G, 28, 11, 'y'); put(G, 27, 12, 'x'); put(G, 28, 12, 'z')
W['W14'] = emit(G, [11, 7])

# ═ W15 마도서 20×18 — 짙은 붉은 가죽 표지 · 청동 모서리 · 가운데 빛나는 룬 원 · 책장 단면 · 걸쇠 · 등 띠
G = grid(20, 18)
for x in range(2, 16):
    for y in range(2, 16):
        c = 'r'
        if y == 2 or x == 2: c = 'R'
        if y == 15 or x == 15: c = 'q'
        put(G, x, y, c)
for y in range(3, 15): put(G, 16, y, 'k' if y % 2 else 'l'); put(G, 17, y, 'l' if y % 2 else 'm')
put(G, 16, 2, 'q'); put(G, 16, 15, 'q')
for y in (5, 12): hrun(G, 2, 3, y, 'y')  # 등 띠
for (cx, cy) in [(3, 3), (14, 3), (3, 14), (14, 14)]:
    put(G, cx, cy, 'x'); put(G, cx + (1 if cx < 8 else -1), cy, 'y'); put(G, cx, cy + (1 if cy < 8 else -1), 'y')
disc(G, 9, 8.5, 3.6, lambda x, y, d: ('B' if d < 1.2 else 'v') if d < 2.4 else ('u' if d > 3.0 else None))
for (x, y) in [(9, 4), (9, 13), (5, 8), (13, 9)]: put(G, x, y, 'v')
hrun(G, 15, 18, 8, 'y'); hrun(G, 15, 18, 9, 'z'); put(G, 18, 8, 'x')
W['W15'] = emit(G, [3, 9])

# ═ W16 사슬낫 34×21 — 감개 자루 · 위로 솟아 앞으로 굽은 작은 낫날 · 자루 끝에서 늘어진 쇠사슬과 추
G = grid(38, 21)
haft(G, 3, 24, 9, 10, k=16)
wrap(G, 4, 12, 9, 10)
vrun(G, 25, 8, 11, 'y'); put(G, 25, 8, 'x'); vrun(G, 26, 8, 11, 'z')
# 낫날: 자루 끝에서 위로 곧게 솟아 앞으로 꺾여 아래를 향한 끝 — 날은 자루 쪽(안쪽)
vrun(G, 25, 2, 8, '3'); vrun(G, 26, 2, 8, '2'); vrun(G, 27, 3, 8, '1')
for y in (4, 6): put(G, 27, y, 'W')
hrun(G, 26, 33, 1, '4'); hrun(G, 25, 34, 2, '3'); hrun(G, 28, 34, 3, '1')
put(G, 25, 1, '4'); put(G, 35, 3, '2'); put(G, 35, 4, '1'); put(G, 36, 5, 'W'); put(G, 34, 4, '1')
for x in (29, 32): put(G, x, 3, 'W')
# 사슬: 자루 끝(x 2)에서 아래로 늘어져 고리 — 고리마다 밝은 점 · 어두운 점
put(G, 2, 9, '3'); put(G, 2, 10, '2'); put(G, 1, 10, '4')
for i in range(12):
    t = i / 11
    x = round(2 + t * 10)
    y = round(11 + math.sin(t * math.pi) * 6)
    put(G, x, y, '2' if i % 2 else '4')
    if i % 2: put(G, x, y - 1 if t < 0.5 else y + 1, '3')
disc(G, 13, 13.5, 1.6, lambda x, y, d: '1' if (x + y) < 26 else '4')
W['W16'] = emit(G, [8, 9])

# ═ B01 그레이번의 녹은 검 50×17 — 검게 그을린 쇠 날에 쇳물 실금 · 잿빛 자루 · 숯불 머리
G = grid(50, 17)
greatsword(G, steel=('3', '4', '4', '5', 'n', 'o'), grip='bcdd', guard=('3', '4', '5'))
for x in range(21, 46):
    y = 8 + round(math.sin(x * 0.7) * 1.6)
    if hsh(x, 1, 9) < 0.75 and get(G, x, y) != '.': put(G, x, y, 'o' if hsh(x, 2, 9) > 0.35 else 'O')
for (x, y) in [(25, 6), (31, 10), (36, 6), (40, 10), (44, 7)]: put(G, x, y, 'n')
put(G, 2, 7, 'O'); put(G, 2, 6, 'o'); put(G, 47, 8, 'O')
W['B01'] = emit(G, [6, 8])

# ═ B10 폭풍 깃털 15×41 — 청록 활대 · 흰 깃털 끝 · 은빛 손잡이 · 밝은 시위
G = grid(15, 41); bow(G, 41, P=('T', 't', 'h'), tip=('k', 'l'), grip='12 34'.replace(' ', ''), string='s', feather='k')
for y in (12, 28): put(G, 9, y, 'T')
W['B10'] = emit(G, [11, 20], bow=True)

for k, v in W.items():
    w = len(v['rows'][0])
    assert all(len(r) == w for r in v['rows']), k
src = ("// 무기 아이템 18종 손에 든 그림 (B 묵직하게 · 2026-12-03) — scratchpad wgrid2.py로 만든다. 글자 = weaponart.js PAL\n"
       "export const WGRID = " + json.dumps(W, ensure_ascii=False, indent=1) + ";\n")
io.open('src/forge/weapongrid.js', 'w', encoding='utf8').write(src)
print('ok', {k: (len(v['rows'][0]), len(v['rows'])) for k, v in W.items()})
