# 소리 계획 8단계: 녹음 음악 만들기
#   python tools/sndmusic.py <받은 자료 폴더>
#   MUSIC 표(갈래 → 곡들)를 읽어 곡마다: 스테레오 44.1kHz → 앞뒤 무음 자르기 → 전체 LUFS −16으로 크기 맞춤(내다보는 리미터 −1dBFS)
#   → 끝 3초 페이드 → public/snd/mus/<갈래>_<n>.ogg (스트리밍용, vorbis q0.5) · src/forge/sndmus.json · 출처는 audio-credits.md 음악 칸
import os, sys, json, math
import numpy as np, soundfile as sf

sys.path.insert(0, os.path.dirname(__file__))
import sndbuild as B

RAW = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "snd", "mus")
MANP = os.path.join(ROOT, "src", "forge", "sndmus.json")
SRCP = os.path.join(ROOT, "tools", "sndsources.json")
CRED = os.path.join(ROOT, "docs", "audio-credits.md")

# 갈래(audmusic.js STYLES) → [(묶음, 파일, {t: (시작, 끝)})]
#   달빛 · 꿈결 같은 판타지(moon.js) · 사실적인 중세 결에 맞춰 관현악 · 하프 · 류트 위주, 칩튠 · 신스 · 공상과학은 뺌
M = lambda sid, f, **o: (sid, f, o)
#   곡끼리 4초 겹쳐 넘기므로 짧은 반복본보다 시작 · 끝이 있는 전곡을 씀 · 너무 긴 곡은 t로 200초 안팎에서 자르고 끝 페이드
MUSIC = {
    "meadow": [M("lost-in-the-meadows", "*"), M("pleasant-creek", "Pleasant Creek Pack/Pleasant Creek.mp3"), M("woodland-fantasy", "*")],
    "folk": [M("medieval-the-old-tower-inn", "The_Old_Tower_Inn.mp3"), M("medieval-the-bards-tale", "The_Bards_Tale.mp3"), M("medieval-minstrel-dance", "Minstrel_Dance_0.mp3")],
    "forest": [M("mystery-forest", "*", t=(0, 200)), M("rpg-the-enchanted-forest-of-min", "*"), M("dark-forest-theme", "*")],
    "cave": [M("cave-theme", "*", t=(0, 200)), M("caves-of-sorrow", "*", t=(0, 200)), M("crystal-cave-song18", "*")],
    "swamp": [M("loop-lonely-witch", "*"), M("creepy-forest-f", "*", t=(0, 200))],
    "march": [M("brave-soldiers", "*"), M("prepare-your-swords", "*"), M("fantasy-armies", "*")],
    "snow": [M("snowfall", "Snowfall_0.ogg"), M("november-snow", "*", t=(0, 200)), M("icy-realm-seven-and-eight", "*")],
    "desert": [M("desert-theme", "*"), M("the-desert-of-dreams", "*")],
    "storm": [M("eye-of-the-storm", "*"), M("fantasy-armies", "*")],
    "sacred": [M("fantasy-choir-3-orchestral-pieces", "Fantasy Choir 2.wav"), M("heavenly-loop", "*"), M("fantasy-choir-3-orchestral-pieces", "Fantasy Choir 3.wav")],
    "sky": [M("beyond-the-clouds-orchestral-theme", "*"), M("up-in-the-sky", "*")],
    "abyss": [M("dark-descent", "*"), M("a-darkness-opus", "*", t=(0, 200)), M("dark-shrine-loop", "*")],
    "epic": [M("the-fall-of-arcana-epic-game-theme-music", "*"), M("epic-orchestral-fantasy-theme", "*")],
    "boss": [M("colossal-boss-battle-theme", "Colossal Boss Battle Theme/Blackmoor Colossus Loop (No Vocals).wav"), M("determined-pursuit-epic-orchestra-loop", "*"), M("boss-battle-2-symphonic-metal", "boss_battle_#2_metal_loop.wav")],
    "title": [M("fantasy-rising-moon", "*", t=(0, 200))],
    "hub": [M("medieval-kings-feast", "Kings_Feast_0.mp3"), M("soliloquy", "*", t=(0, 200))],
    "result": [M("fantasy-lament-for-a-warriors-soul", "Lament_for_a_Warriors_Soul.mp3")],
    # 시험장(테스트 모드, 2026-12-13): 매트릭스풍 검은 평지 — 여기만 전자음 (BlueBeat는 17초 반복본이라 8번 이어 붙여 씀: 이 표로는 짧아서 빠짐)
    "lab": [M("cyberpunk-moonlight-sonata", "*"), M("net-infiltration", "net_infiltration.wav", t=(0, 200)), M("bluebeat-01-loop-cyberpunk-lab-music", "*")],
    "rift": [M("mythica", "*", t=(0, 200)), M("mysterious-ambience-song21", "*"), M("tragic-ambient-main-menu", "*")],
}
if os.path.exists(os.path.join(os.path.dirname(__file__), "sndmusic_pick.json")):
    # 묶음 속 어느 파일을 쓸지 (한 묶음에 여러 곡 · 형식이 있을 때) — 고른 결과를 적어 둔 표
    PICK = json.load(open(os.path.join(os.path.dirname(__file__), "sndmusic_pick.json"), encoding="utf-8"))
else:
    PICK = {}

AUD = (".ogg", ".mp3", ".wav", ".flac", ".aif", ".aiff")


def files_of(sid):
    d = os.path.join(RAW, sid)
    out = []
    for root, _, fs in os.walk(d):
        if "__MACOSX" in root:
            continue
        for f in fs:
            if f.lower().endswith(AUD) and not f.startswith("._"):
                out.append(os.path.relpath(os.path.join(root, f), d).replace("\\", "/"))
    return sorted(out)


def lufs_i(x):
    return B.lufs_m(x, B.SR)[1]


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        f.endswith(".ogg") and os.remove(os.path.join(OUT, f))
    srcs = json.load(open(SRCP, encoding="utf-8"))
    man = {"styles": {}, "tracks": {}}
    used = set()
    done = {}  # 같은 곡을 다른 갈래에서도 쓰면 파일 하나를 같이 씀
    for style, L in MUSIC.items():
        n = 0
        for sid, f, o in L:
            fs = files_of(sid)
            if not fs:
                print("  ! 없음", style, sid)
                continue
            f = PICK.get(sid) or f
            key = (sid, f, str(o))
            if key in done:
                man["styles"].setdefault(style, []).append(done[key])
                print(f"  {style}: {done[key]} 같이 씀")
                continue
            if f == "*":
                # 같은 곡의 형식 여럿이면 ogg > flac > wav > mp3 하나만
                rank = lambda p: [".ogg", ".flac", ".wav", ".aif", ".aiff", ".mp3"].index(os.path.splitext(p)[1].lower())
                f = sorted(fs, key=lambda p: (rank(p), len(p)))[0]
            x, sr = B.load(os.path.join(RAW, sid, f))
            x = B.to_sr(x, sr)
            if x.shape[1] == 1:
                x = np.repeat(x, 2, axis=1)
            x = x[:, :2]
            if "t" in o:
                a, b = o["t"]
                x = x[int(a * B.SR): int(b * B.SR) if b else None]
            x = B.trim(x, thr_db=-55, tail_db=-60, fade=0.01)
            dur = len(x) / B.SR
            if dur < 20:
                print("  ! 너무 짧음", style, sid, f, round(dur, 1))
                continue
            # 전체 크기 맞춤 (−16 LUFS) · 리미터
            for _ in range(3):
                it = lufs_i(x)
                g = min(10 ** (12 / 20), 10 ** ((-16 - it) / 20))
                if abs(20 * math.log10(g)) < 0.3:
                    break
                x = x * g
                if np.abs(x).max() > 0.89:
                    x = B.limit(x)
            # 중간에서 자른 곡은 끝을 더 길게 흐림
            nf = int((7 if "t" in o else 3) * B.SR)
            x[-nf:] *= np.linspace(1, 0, nf)[:, None] ** 1.5
            fn = f"mus/{style}_{n}.ogg"
            with sf.SoundFile(os.path.join(OUT, f"{style}_{n}.ogg"), "w", B.SR, 2, format="OGG", subtype="VORBIS", compression_level=0.55) as fo:
                q = x.astype(np.float32)
                for k in range(0, len(q), 4096):
                    fo.write(q[k:k + 4096])
            man["styles"].setdefault(style, []).append(fn)
            done[key] = fn
            man["tracks"][fn] = {"dur": round(dur, 2), "src": sid}
            used.add(sid)
            size = os.path.getsize(os.path.join(OUT, f"{style}_{n}.ogg"))
            print(f"  {style}_{n}: {sid}/{f} · {dur:.0f}초 · {lufs_i(x):.1f} LUFS · {size/1e6:.2f}MB")
            n += 1
    json.dump(man, open(MANP, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # 출처: audio-credits.md의 음악 칸을 새로 씀
    lines = open(CRED, encoding="utf-8").read().split("\n## 음악")[0].rstrip("\n")
    mus = ["", "## 음악", ""]
    for sid in sorted(used, key=lambda s: srcs.get(s, {}).get("title", s).lower()):
        s = srcs.get(sid)
        mus.append(f"- **{s['title']}** — {s['author']} · {s['lic']} · {s['url']}" if s else f"- {sid}")
    open(CRED, "w", encoding="utf-8").write(lines + "\n" + "\n".join(mus) + "\n")
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f"음악 {sum(len(v) for v in man['styles'].values())}곡 · {tot/1e6:.1f}MB")


main()
