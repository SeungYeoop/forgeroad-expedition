# 소리 빌드: tools/sndrecipe.py의 표대로 원본 음원(받은 자료 폴더)을 다듬어 public/snd/<묶음>/<이름>_<n>.ogg 로 쓰고
#   src/forge/sndman.json (재생 표) · docs/audio-credits.md (출처) · tools/out/sndreport.tsv (크기 측정)를 만든다.
#   python tools/sndbuild.py <받은 자료 폴더> [이름 …]   (이름을 주면 그것만 다시)
#
# 다듬기: 모노(효과음) → 44.1kHz → 앞 무음 자름(5ms 남김) → 뒤 −60dB 아래 자름 + 페이드 → 크기 맞춤(K-가중 순간 최대 LUFS 목표) → 최고점 −1dBFS 제한 → ogg(vorbis)
#   split: 한 파일에 여러 소리가 든 경우 무음 구간으로 나눠 변주로 씀
import json, os, sys, math, re, glob
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, lfilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from sndrecipe import SOUNDS  # noqa: E402
SOURCES = json.load(open(os.path.join(ROOT, "tools", "sndsources.json"), encoding="utf-8"))

RAW = sys.argv[1]
ONLY = set(sys.argv[2:])
_dbp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "snddb.json")
DBO = json.load(open(_dbp, encoding="utf-8")) if os.path.exists(_dbp) else {}
SR = 44100
OUT = os.path.join(ROOT, "public", "snd")
MANP = os.path.join(ROOT, "src", "forge", "sndman.json")


def kfilter(x, sr):
    # BS.1770 K-가중 (48k 계수를 sr에 맞춰 근사: 바이쿼드 두 개)
    def shelf(f0=1681.97, G=3.99984, Q=0.7071752):
        K = math.tan(math.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** 0.4996667741545416
        a0 = 1 + K / Q + K * K
        b = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]
        a = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
        return b, a
    def hp(f0=38.13547, Q=0.5003270):
        K = math.tan(math.pi * f0 / sr); a0 = 1 + K / Q + K * K
        return [1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    b, a = shelf(); y = lfilter(b, a, x, axis=0)
    b, a = hp(); return lfilter(b, a, y, axis=0)


def lufs_m(x, sr):
    # 순간(400ms) 최대 · 전체(integrated 근사) LUFS
    y = kfilter(x, sr)
    p = (y ** 2) if y.ndim == 1 else (y ** 2).sum(axis=1)
    w = int(0.4 * sr)
    if len(p) < w:
        p = np.pad(p, (0, w - len(p)))
    c = np.concatenate([[0], np.cumsum(p)])
    hop = max(1, int(0.1 * sr))
    ms = [(c[i + w] - c[i]) / w for i in range(0, len(p) - w + 1, hop)]
    mx = max(ms) if ms else 1e-12
    ms = np.array(ms)
    gate = ms[ms > mx * 10 ** (-20 / 10)]
    it = gate.mean() if len(gate) else mx
    return -0.691 + 10 * math.log10(mx + 1e-12), -0.691 + 10 * math.log10(it + 1e-12)


def load(path):
    x, sr = sf.read(path, always_2d=True, dtype="float64")
    return x, sr


def to_sr(x, sr):
    if sr == SR:
        return x
    g = math.gcd(sr, SR)
    return resample_poly(x, SR // g, sr // g, axis=0)


def trim(x, thr_db=-50, tail_db=-60, pre=0.005, fade=0.02):
    env = np.abs(x).max(axis=1)
    pk = env.max() + 1e-12
    on = np.where(env > pk * 10 ** (thr_db / 20))[0]
    if not len(on):
        return x[:0]
    i0 = max(0, on[0] - int(pre * SR))
    # 뒤: 50ms 창 RMS가 tail_db 아래로 내려간 뒤를 자름
    w = int(0.05 * SR)
    sq = np.concatenate([[0], np.cumsum(env ** 2)])
    rms = np.sqrt([(sq[min(len(env), i + w)] - sq[i]) / w for i in range(0, len(env), w // 2)])
    lim = pk * 10 ** (tail_db / 20)
    last = 0
    for k, r in enumerate(rms):
        if r > lim:
            last = k
    i1 = min(len(x), (last + 2) * (w // 2) + w)
    y = x[i0:i1].copy()
    nf = min(len(y) // 4, int(fade * SR))
    if nf > 1:
        y[-nf:] *= np.linspace(1, 0, nf)[:, None] ** 2
    ni = min(len(y) // 8, int(0.002 * SR))
    if ni > 1 and i0 > 0:
        y[:ni] *= np.linspace(0, 1, ni)[:, None]
    return y


def split(x, gap=0.12, thr_db=-40, minlen=0.04):
    env = np.abs(x).max(axis=1)
    pk = env.max() + 1e-12
    act = env > pk * 10 ** (thr_db / 20)
    w = int(gap * SR)
    segs, i, n = [], 0, len(act)
    idx = np.where(act)[0]
    if not len(idx):
        return []
    s0 = idx[0]; prev = idx[0]
    for j in idx[1:]:
        if j - prev > w:
            segs.append((s0, prev)); s0 = j
        prev = j
    segs.append((s0, prev))
    out = []
    for a, b in segs:
        a2 = max(0, a - int(0.01 * SR)); b2 = min(n, b + int(gap * 0.8 * SR))
        if (b - a) / SR >= minlen:
            out.append(x[a2:b2])
    return out


def limit(x, ceil=0.89, att=0.002, rel=0.06):
    # 앞을 내다보는 리미터: 3ms 최고점 유지 → 바로 줄이고 60ms에 걸쳐 풀림 (최고점만 눌러 크기를 맞출 수 있게)
    from scipy.ndimage import maximum_filter1d
    env = np.abs(x).max(axis=1)
    la = max(1, int(att * SR))
    env = maximum_filter1d(env, size=la * 2 + 1)
    g = np.minimum(1.0, ceil / (env + 1e-9))
    # 풀림: 위로 올라갈 때만 천천히 (한 극 필터를 뒤집어 최솟값 유지)
    a = math.exp(-1 / (rel * SR))
    out = np.empty_like(g)
    cur = 1.0
    for i in range(len(g)):
        v = g[i]
        cur = v if v < cur else v + (cur - v) * a
        out[i] = cur
    out = np.roll(out, -la)
    out[-la:] = out[-la - 1]
    return x * out[:, None]


def build_one(name, R, man, rep, credits):
    vars_ = []
    srcs = []
    for src in R["src"]:
        sid, fpath = src[0], src[1]
        opt = src[2] if len(src) > 2 else {}
        if any(c in fpath for c in "*?["):
            hits = sorted(glob.glob(os.path.join(RAW, sid, fpath)))
            if not hits:
                print("  ! 없음", name, sid, fpath)
            srcs += [(sid, os.path.relpath(h, os.path.join(RAW, sid)), opt) for h in hits]
        else:
            srcs.append((sid, fpath, opt))
    per = {}  # 원본 묶음(글롭 한 줄)마다 변주 → 고를 때 번갈아 (앞 묶음만 다 쓰지 않게)
    for sid, fpath, opt in srcs:
        vars_ = per.setdefault((sid, opt.get("k", 0) if isinstance(opt, dict) else 0, id(opt)), [])
        path = os.path.join(RAW, sid, fpath)
        if not os.path.exists(path):
            print("  ! 없음", name, path)
            continue
        x, sr = load(path)
        x = to_sr(x, sr)
        if "t" in opt:
            a, b = opt["t"]
            x = x[int(a * SR): int(b * SR) if b else None]
        stereo = R.get("stereo", False)
        x = x if stereo and x.shape[1] == 2 else x.mean(axis=1, keepdims=True)
        if R.get("hp"):  # 저역 웅웅거림(손잡이 · 바닥 울림) 거르기
            from scipy.signal import butter, sosfilt
            x = sosfilt(butter(4, R["hp"], "highpass", fs=SR, output="sos"), x, axis=0)
        if R.get("lp"):
            from scipy.signal import butter, sosfilt
            x = sosfilt(butter(4, R["lp"], "lowpass", fs=SR, output="sos"), x, axis=0)
        parts = split(x, opt.get("gap", 0.12), opt.get("thr", -40)) if opt.get("split") else [x]
        if opt.get("pick"):
            parts = [parts[i] for i in opt["pick"] if i < len(parts)]
        for p in parts:
            if not R.get("loop"):
                p = trim(p, tail_db=R.get("tail", -60), fade=R.get("fade", 0.02))
            if len(p) < 0.01 * SR:
                continue
            if R.get("maxlen") and len(p) > R["maxlen"] * SR:
                p = p[: int(R["maxlen"] * SR)]
                nf = int(0.06 * SR); p[-nf:] *= np.linspace(1, 0, nf)[:, None] ** 2
            vars_.append(p)
        credits.add(sid)
    lists = [v for v in per.values() if v]
    vars_ = []
    for i in range(max((len(v) for v in lists), default=0)):
        vars_ += [v[i] for v in lists if i < len(v)]
    if not vars_:
        print("  ! 변주 없음", name)
        return
    vars_ = vars_[: R.get("max", 6)]
    files, lu, vg = [], [], []
    grp = R.get("group", "core")
    os.makedirs(os.path.join(OUT, grp), exist_ok=True)
    for i, p in enumerate(vars_):
        if R.get("loop"):
            # 이음매: 끝 0.5초를 앞에 겹쳐 섞음(교차 페이드)
            n = min(len(p) // 4, int(R.get("xf", 0.5) * SR))
            a, b = p[:n].copy(), p[-n:].copy()
            r = np.linspace(0, 1, n)[:, None]
            p = p[: len(p) - n].copy()
            p[:n] = a * np.sqrt(r) + b * np.sqrt(1 - r)
        tgt = R.get("lufs", -18)
        for _ in range(3):  # 리미터가 크기를 깎으니 몇 번 맞춤 (최대 +12dB까지만 끌어올림)
            m, it = lufs_m(p, SR)
            g = min(10 ** (12 / 20), 10 ** ((tgt - (it if R.get("loop") else m)) / 20))
            if abs(20 * math.log10(g)) < 0.3:
                break
            p = p * g
            if np.abs(p).max() > 0.89:
                p = limit(p)
        m2, i2 = lufs_m(p, SR)
        vg.append(i2 if R.get("loop") else m2)
        fn = f"{grp}/{name}_{i}.ogg"
        # 긴 ogg를 한 번에 쓰면 libsndfile vorbis가 스택을 넘침 → 4096장씩
        with sf.SoundFile(os.path.join(OUT, fn), "w", SR, p.shape[1], format="OGG", subtype="VORBIS", compression_level=R.get("cl", 0.6 if R.get("loop") else 0.4)) as fo:
            q = p.astype(np.float32)
            for k in range(0, len(q), 4096):
                fo.write(q[k:k + 4096])
        files.append(fn)
        lu.append(m2)
        rep.append(f"{name}\t{i}\t{len(p)/SR:.3f}\t{m2:.1f}\t{20*math.log10(np.abs(p).max()+1e-9):.1f}\t{os.path.getsize(os.path.join(OUT, fn))}")
    S = {"f": files}
    # 변주끼리 크기만 맞춤(vg, 가운데 값 기준 ±4dB): 리미터에 걸린 변주가 다른 변주보다 작게 들리지 않게
    #   소리 전체 크기는 바꾸지 않음 — 짧은 소리(딸깍 · 막기)는 순간 LUFS가 실제보다 작게 재어져 목표까지 올리면 너무 커짐
    if len(vg) > 1:
        mid = float(np.median(vg))
        vg = [round(max(-4, min(4, mid - v)), 1) for v in vg]
        if max(abs(v) for v in vg) > 0.7:
            S["vg"] = vg
    for k in ("db", "gap", "poly", "prio", "ref", "far", "verb", "pj", "vj", "duck", "bus", "rate", "fade"):
        if k in R:
            S[k] = R[k]
    # 크기 맞춤표(tools/snddb.json): 옛 합성음의 이름별 크기를 기준으로 잰 재생 크기 — 표의 db보다 앞섬
    if name in DBO:
        S["db"] = DBO[name]
    man["sounds"][name] = S
    man["groups"].setdefault(grp, [])
    for f in files:
        if f not in man["groups"][grp]:
            man["groups"][grp].append(f)
    print(f"  {name}: {len(files)}개 · 순간최대 {min(lu):.1f}~{max(lu):.1f} LUFS")


def main():
    man = json.load(open(MANP, encoding="utf-8")) if ONLY and os.path.exists(MANP) else {"groups": {}, "sounds": {}}
    if ONLY:
        for n in ONLY:
            old = man["sounds"].pop(n, None)
            if old:
                for g in man["groups"].values():
                    for f in old["f"]:
                        f in g and g.remove(f)
    rep, credits = [], set()
    for name, R in SOUNDS.items():
        if ONLY and name not in ONLY:
            continue
        build_one(name, R, man, rep, credits)
    json.dump(man, open(MANP, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    os.makedirs(os.path.join(ROOT, "tools", "out"), exist_ok=True)
    with open(os.path.join(ROOT, "tools", "out", "sndreport.tsv"), "a" if ONLY else "w", encoding="utf-8") as f:
        f.write("\n".join(rep) + "\n")
    # 출처 (쓰인 자료 전부, 이름순)
    used = sorted({s[0] for R in SOUNDS.values() for s in R["src"]})
    lines = ["# 소리 출처 (Audio credits)", "", "게임에 쓰인 녹음 음원과 음악. 모두 상업적 사용이 허용되는 라이선스(CC0 · CC-BY · OGA-BY)이며, 비상업 전용(NC)은 쓰지 않는다.", "CC-BY · OGA-BY 자료는 아래처럼 작가 · 제목 · 라이선스를 밝힌다. 원본을 잘라 쓰고 크기 · 길이를 다듬었다.", ""]
    for sid in used:
        S = SOURCES.get(sid)
        if S:
            lines.append(f"- **{S['title']}** — {S['author']} · {S['lic']} · {S['url']}")
    open(os.path.join(ROOT, "docs", "audio-credits.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for g in man["groups"].values() for f in g if os.path.exists(os.path.join(OUT, f)))
    print(f"소리 {len(man['sounds'])}개 · 파일 {sum(len(g) for g in man['groups'].values())}개 · {tot/1e6:.2f} MB")


if __name__ == "__main__":
    main()
