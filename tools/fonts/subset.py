# 글꼴 줄이기: 원본 Galmuri(tools/fonts/src/*.woff2, 한글 11,172자) → 게임에 쓰는 글자만 남긴 src/assets/*.woff2
#   python tools/fonts/subset.py      (npm run fonts)
# 남기는 글자: src 아래 .js/.json/.css/.html과 index.html에 나오는 모든 글자 + 자주 쓰는 한글 2,350자(KS X 1001) + ASCII + 문장 부호
# 남긴 글자 목록은 tools/fonts/chars.txt — guard(lint 단계)가 src에 목록에 없는 글자가 생기면 "npm run fonts"를 하라고 알린다
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
SRC_FONTS = os.path.join(ROOT, "tools", "fonts", "src")
OUT = os.environ.get("FONT_OUT") or os.path.join(ROOT, "src", "assets")

chars = set()
for base, dirs, files in os.walk(os.path.join(ROOT, "src")):
    for f in files:
        if f.endswith((".js", ".json", ".css", ".html")):
            with open(os.path.join(base, f), encoding="utf-8", errors="ignore") as fh:
                chars.update(fh.read())
for f in ("index.html",):
    p = os.path.join(ROOT, f)
    if os.path.exists(p):
        with open(p, encoding="utf-8", errors="ignore") as fh:
            chars.update(fh.read())
# 자주 쓰는 한글 2,350자 (KS X 1001 완성형)
for hi in range(0xB0, 0xC9):
    for lo in range(0xA1, 0xFF):
        try:
            chars.add(bytes([hi, lo]).decode("euc-kr"))
        except UnicodeDecodeError:
            pass
chars.update(chr(c) for c in range(0x20, 0x7F))
chars.update("·…–—‘’“”「」『』《》〈〉【】→←↑↓★☆●○■□▲△▼▽◆◇♥♡※×÷±°%‰")
chars = {c for c in chars if ord(c) >= 0x20}

keep_total = 0
for name in sorted(os.listdir(SRC_FONTS)):
    if not name.endswith(".woff2"):
        continue
    font = TTFont(os.path.join(SRC_FONTS, name))
    cmap = font.getBestCmap()
    have = {c for c in chars if ord(c) in cmap}
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    sub = subset.Subsetter(options=opts)
    sub.populate(unicodes=[ord(c) for c in have])
    sub.subset(font)
    out = os.path.join(OUT, name)
    font.flavor = "woff2"
    font.save(out)
    a, b = os.path.getsize(os.path.join(SRC_FONTS, name)), os.path.getsize(out)
    keep_total = max(keep_total, len(have))
    print(f"{name}: {a // 1024}KB → {b // 1024}KB · 글자 {len(have)}")

with open(os.path.join(ROOT, "tools", "fonts", "chars.txt"), "w", encoding="utf-8") as fh:
    fh.write("".join(sorted(chars)))
print(f"남긴 글자 목록 tools/fonts/chars.txt ({len(chars)}자)")
