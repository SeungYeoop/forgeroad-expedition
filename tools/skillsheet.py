# 스킬 사진 모음: skillshot.mjs 폴더 → 스킬 한 줄(6장), 주인공 둘레를 잘라 붙임
#   python tools/skillsheet.py 폴더 결과.png [가로 반폭=170] [세로 위=150] [세로 아래=70]
import sys, json, os, re
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
hw = int(sys.argv[3]) if len(sys.argv) > 3 else 170
up = int(sys.argv[4]) if len(sys.argv) > 4 else 150
dn = int(sys.argv[5]) if len(sys.argv) > 5 else 70
crops = json.load(open(os.path.join(d, "crops.json")))
rows = {}
for f in sorted(crops):
    m = re.match(r"(\w+)_(\d+)\.png", f)
    rows.setdefault(m.group(1), []).append((int(m.group(2)), f))
W, H = hw * 2, up + dn
ncol = max(len(v) for v in rows.values())
sheet = Image.new("RGB", (60 + ncol * (W + 4), len(rows) * (H + 4)), (20, 18, 24))
dr = ImageDraw.Draw(sheet)
for r, (sid, fs) in enumerate(sorted(rows.items())):
    dr.text((6, r * (H + 4) + H // 2 - 6), sid, fill=(230, 220, 200))
    for k, f in sorted(fs):
        x, y = crops[f][:2]
        im = Image.open(os.path.join(d, f)).convert("RGB")
        ax = min(max(0, x - hw + 60), im.width - W)
        c = im.crop((ax, y - up, ax + W, y + dn))
        sheet.paste(c, (60 + k * (W + 4), r * (H + 4)))
sheet.save(out)
print(out, sheet.size)
