# ⑥ 6-6 빛 규칙 재기 (2026-12-05)   python tools/lightcheck.py <폴더>   (tools/lightcheck.mjs 사진 A·B·C)
#   path  (가운데 타원 안) 걷는 길 윗면(지형 맨 윗 3px)과 같은 자리 뒤 배경(C)의 밝기 차 (L*, 0~100) — 열마다, 가운데값 ≥ 12 (모자란 열 비율은 참고)
#   hero  주인공 그림(A−B 다른 곳)의 밝기와 그 자리 뒤(B)의 밝기 차 ≥ 18
#   color 화면 색 나눔: 바탕(가장 큰 색 무리, 무채색 포함) · 보조 · 강조(선명하고 밝은 색) — 강조 ≤ 8%, 바탕 ≥ 55%
import sys, os, glob, json
import numpy as np
from PIL import Image
d = sys.argv[1]
def L(a):  # sRGB → L*
    c = a / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    Y = c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722
    return np.where(Y > 0.008856, 116 * np.cbrt(Y) - 16, 903.3 * Y)
fails = 0
for fa in sorted(glob.glob(os.path.join(d, "*_A.png"))):
    z = os.path.basename(fa)[:-6]
    A, B, C = (np.asarray(Image.open(os.path.join(d, f"{z}_{k}.png")).convert("RGB")).astype(np.float32) for k in "ABC")
    fd = os.path.join(d, f"{z}_D.png")
    Dw = np.asarray(Image.open(fd).convert("RGB")).astype(np.float32) if os.path.exists(fd) else C
    WM = np.abs(C - Dw).sum(2) > 24  # 뒷벽이 있는 곳
    LA, LB, LC = L(A), L(B), L(C)
    hero = np.abs(A - B).sum(2) > 30
    hero_s = float(LA[hero].mean() - LB[hero].mean()) if hero.sum() > 50 else 0  # + 주인공이 더 밝다
    hero_d = abs(hero_s) if hero.sum() > 50 else -1
    T = np.abs(B - C).sum(2) > 24
    H, W = T.shape
    cols, cols_L, cols_W = [], [], []
    for x in range(0, W, 2):
        col = T[:, x]
        ys = np.nonzero(col[4:] & ~col[3:-1] & ~col[2:-2] & ~col[1:-3] & ~col[:-4])[0] + 4  # 위 4px가 비고 여기서 지형 시작
        for y in ys:
            if ((x - W / 2) / (W * 0.36)) ** 2 + ((y - H * 0.55) / (H * 0.4)) ** 2 > 1: continue  # 보는 곳(가운데 타원)만 — 가장자리는 어둠 테에 묻힌다
            if y + 3 >= H or not col[y:y + 3].all(): continue
            cols.append(LB[y:y + 3, x].mean() - LC[y:y + 3, x].mean()); cols_L.append(LB[y:y + 3, x].mean()); cols_W.append(WM[y:y + 3, x].any())
    # 게임이 준 발 디디는 윗면이 있으면 그것만 (보이는 윤곽은 충돌보다 ±3px — 그 근처에서 지형이 시작하는 곳부터 3px)
    ft = os.path.join(d, f"{z}_tops.json")
    J = None
    try: J = json.load(open(ft)) if os.path.exists(ft) else None
    except ValueError: J = None  # 발판을 못 받은 구역("ERR …")은 그림에서 찾은 윗면으로
    if J:
        k = J["k"]; cols, cols_L, cols_W = [], [], []
        for x, y in J["tops"]:
            if x >= W or ((x - W / 2) / (W * 0.36)) ** 2 + ((y - H * 0.55) / (H * 0.4)) ** 2 > 1: continue
            y0 = None
            for yy in range(max(0, int(y - 4 * k)), min(H - 1, int(y + 4 * k))):
                if T[yy, x]: y0 = yy; break
            if y0 is None: continue
            n = max(2, int(round(3 * k)))
            if y0 + n >= H: continue
            cols.append(LB[y0:y0 + n, x].mean() - LC[y0:y0 + n, x].mean()); cols_L.append(LB[y0:y0 + n, x].mean()); cols_W.append(WM[y0:y0 + n, x].any())
    cols = np.array(cols)
    path_med = float(np.median(np.abs(cols))) if len(cols) else -1
    path_sgn = float(np.median(cols)) if len(cols) else 0
    path_L = float(np.median(cols_L)) if len(cols) else 0
    path_low = float((np.abs(cols) < 12).mean()) if len(cols) else 1
    # 색 나눔
    hsv = np.asarray(Image.fromarray(A.astype(np.uint8)).convert("HSV")).astype(np.float32) / 255.0
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    m = ~hero
    tot = m.sum()
    hb = (h * 24).astype(int) % 24  # 15도 칸
    chrom = (s >= 0.12) & m
    bins = np.bincount(hb[chrom], minlength=24)
    k = int(np.argmax(bins))
    dist = np.minimum((hb - k) % 24, (k - hb) % 24)  # 바탕 색 무리에서 떨어진 칸 수
    inbase = (s < 0.12) | (dist <= 3)  # 바탕: 무채색 + 가장 큰 색 무리 ±45도
    acc = m & ~inbase & (s > 0.5) & (v > 0.45)  # 강조: 바탕과 다른 색인데 선명하고 밝은 것
    base = (m & inbase).sum() / tot; accent = acc.sum() / tot; second = 1 - base - accent
    ok = path_med >= 12 and hero_d >= 18 and accent <= 0.08 and base >= 0.55
    fails += not ok
    print(json.dumps({"z": z, "path_med": round(path_med, 1), "path_low%": round(path_low * 100), "n": len(cols), "sgn": round(path_sgn, 1), "wall%": round(100 * float(np.mean(cols_W))) if len(cols) else 0, "pathL": round(path_L), "hero": round(float(hero_d), 1), "heroS": round(hero_s, 1), "heroN": int(hero.sum()),
                      "base%": round(base * 100), "sub%": round(second * 100), "acc%": round(accent * 100, 1), "ok": bool(ok)}, ensure_ascii=False))
print("실패", fails)
