# tools/bake.mjs가 부른다: 원본 픽셀(raw) → 무손실 webp, 다시 풀어 똑같은지 확인, 이름에 내용 지문
import hashlib, io, json, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

def one(a):
    tmp, out, name, w, h = a
    p = os.path.join(tmp, name + ".raw")
    im = Image.frombytes("RGBA", (w, h), open(p, "rb").read())
    f = io.BytesIO()
    im.save(f, "WEBP", lossless=True, quality=90, method=6, exact=False)
    b = f.getvalue()
    f.seek(0)
    back = Image.open(f).convert("RGBA")
    # 투명한 점의 색은 안 본다
    z = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    mask = lambda i: Image.composite(i, z, i.getchannel("A").point(lambda v: 255 if v else 0)).tobytes()
    if mask(im) != mask(back):
        raise SystemExit("다르다: " + name)
    d = hashlib.sha1(b).hexdigest()[:8]
    open(os.path.join(out, f"{name}-{d}.webp"), "wb").write(b)
    os.remove(p)
    return name, d, len(b)

if __name__ == "__main__":
    tmp, out = sys.argv[1:3]
    dims = json.load(open(os.path.join(tmp, "dims.json"), encoding="utf8"))
    with ProcessPoolExecutor(max(1, min(8, (os.cpu_count() or 2) - 3))) as ex:
        r = sorted(ex.map(one, [(tmp, out, *d) for d in dims]))
    print(json.dumps({"map": {n: d for n, d, _ in r}, "bytes": sum(b for *_, b in r)}))
