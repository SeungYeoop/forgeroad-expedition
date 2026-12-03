# 이펙트 덮임 비율 (품질 계획 ② 합격 기준: 이펙트는 최대 0.35초 뒤 투명도 50% 이하)
#   python tools/inkcov.py <skillshot INK=1 폴더> [기준 장 = 3]
#   장마다 (보통 사진 − 이펙트만 숨긴 사진) 차이 칸 수 = 이펙트가 덮은 넓이. 기준 장(0.35초) ÷ 그 앞 장들 중 최대 ≤ 0.5 이면 통과
import os, sys, json
from PIL import Image, ImageChops
d = sys.argv[1]
K = int(sys.argv[2]) if len(sys.argv) > 2 else 3
ids = sorted({f.rsplit("_", 1)[0] for f in os.listdir(d) if f.endswith("_0.png")})
crops = json.load(open(os.path.join(d, "crops.json")))
def ink(a, b):
    # 주인공 · 적이 있는 띠만 (하늘의 달빛 · 별 반짝임은 시각에 따라 바뀌어 빼고 센다)
    c = crops.get(os.path.basename(a), [640, 440])
    box = (max(0, c[0] - 100), max(0, c[1] - 170), min(1280, c[0] + 560), min(720, c[1] + 60))
    D = ImageChops.difference(Image.open(a).convert("RGB").crop(box), Image.open(b).convert("RGB").crop(box)).convert("L")
    return sum(1 for v in D.getdata() if v > 24)
# 시각 목록(TT와 같게, 쉼표)을 주면: 장마다 그 장 이후 0.35초가 지난 첫 장의 덮임이 그 장의 절반 이하인지 (늦게 시작하는 연출도 공평하게)
TT = [float(x) for x in os.environ.get("TT", "").split(",") if x]
rows = []
for sid in ids:
    cov = []
    for k in range(len(TT) if TT else K + 1):
        f, g = os.path.join(d, f"{sid}_{k}.png"), os.path.join(d, f"{sid}_{k}_bare.png")
        if not (os.path.exists(f) and os.path.exists(g)): break
        cov.append(ink(f, g))
    if TT:
        worst = 0.0
        for a in range(len(cov)):
            j = next((b for b in range(a + 1, len(cov)) if TT[b] >= TT[a] + 0.35 - 1e-6), None)
            if j is None or cov[a] < 3000: continue
            worst = max(worst, 0.0 if cov[j] < 3000 else cov[j] / cov[a])
        rows.append((sid, cov, round(worst, 2)))
        continue
    if len(cov) <= K: continue
    peak = max(cov[:K]) or 1
    rows.append((sid, cov, 0.0 if cov[K] < 3000 else round(cov[K] / peak, 2)))
for r in rows: print(r[0], r[1], r[2])
bad = [r[0] for r in rows if r[2] > 0.5]
print(f"pass {len(rows) - len(bad)}/{len(rows)} over:", bad)
