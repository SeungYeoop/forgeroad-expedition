# 결투 사진 모음: python tools/duelsheet.py 폴더 출력.png [열=4]
import sys, glob, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
fs = sorted(glob.glob(os.path.join(src, "*.png")))
W, H = 360, 216
rows = (len(fs) + cols - 1) // cols
sheet = Image.new("RGB", (cols * W, rows * (H + 14)), (20, 20, 24))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f).convert("RGB").resize((W, H), Image.NEAREST)
    x, y = (i % cols) * W, (i // cols) * (H + 14)
    sheet.paste(im, (x, y + 14))
    d.text((x + 3, y + 1), os.path.basename(f).split("_", 2)[-1][:-4], fill=(230, 230, 230))
sheet.save(out)
