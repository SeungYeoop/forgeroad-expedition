# 스킬마다 한 장(가장 효과가 많은 장)을 골라 격자로: python tools/skillgrid.py 폴더 결과.png [열=5]
import sys, json, os, re
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
ncol = int(sys.argv[3]) if len(sys.argv) > 3 else 5
c = json.load(open(os.path.join(d, "crops.json")))
best = {}
for f, v in c.items():
    sid = f.split("_")[0]
    score = v[4] if len(v) > 4 else 0
    if sid not in best or score > best[sid][1]: best[sid] = (f, score)
W, H = 420, 160
ids = sorted(best)
rows = (len(ids) + ncol - 1) // ncol
sheet = Image.new("RGB", (ncol * (W + 4), rows * (H + 4)), (20, 18, 24))
dr = ImageDraw.Draw(sheet)
for i, sid in enumerate(ids):
    f = best[sid][0]; x, y = c[f][:2]
    im = Image.open(os.path.join(d, f)).convert("RGB")
    ax = min(max(0, x - 140), im.width - W)
    sheet.paste(im.crop((ax, y - 115, ax + W, y + 45)), ((i % ncol) * (W + 4), (i // ncol) * (H + 4)))
    dr.text(((i % ncol) * (W + 4) + 4, (i // ncol) * (H + 4) + 4), sid, fill=(255, 240, 200))
sheet.save(out); print(out, sheet.size)
