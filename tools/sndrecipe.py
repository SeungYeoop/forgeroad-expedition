# 소리 표 (소리 계획): 게임 소리 이름 → 원본(받은 자료 묶음, 파일 · 글롭) + 다듬기 · 재생 설정. tools/sndbuild.py가 읽는다.
#   lufs: 순간 최대 목표(효과음) / 전체 목표(loop) · db: 재생 크기 보정 · gap: 최소 간격 · poly: 같은 소리 동시 상한 · prio: 우선순위(클수록 안 끊김)
#   ref/far: 위치 소리 거리(px) · verb: 울림 보냄 · pj: 음높이 흔들림 · vj: 크기 흔들림(dB) · duck: 음악 줄임 · bus: sfx|amb|ui
#   group: core(시작할 때) · z_<구역>(구역에 들어갈 때) · split: 한 파일 안 여러 소리를 나눔 · loop: 이어지는 소리
FX = "fantasy-sound-effects-library/Fantasy Sound Library/Wav"
RPG = "rpg-sound-pack/RPG Sound Pack"
KEN = "50-rpg-sound-effects/OGG"
OWL = "sound-effects-pack"


def S(sid, path, **o):
    return [sid.split("/")[0], ("/".join(sid.split("/")[1:]) + "/" if "/" in sid else "") + path, o] if o else [sid.split("/")[0], ("/".join(sid.split("/")[1:]) + "/" if "/" in sid else "") + path]


SOUNDS = {
    # ── 전투: 주인공 ──
    "swing": {"src": [S("swishes-sound-pack/swishes", "swish-*.wav"), S(RPG + "/battle", "swing*.wav")], "lufs": -21, "gap": 0.03, "pj": 0.06, "max": 8, "verb": 0.08},
    "swingHeavy": {"src": [S("swish-bamboo-stick-weapon-swhoshes", f"swosh-{n:02d}.flac") for n in (24, 29, 30, 33, 34, 38)], "lufs": -18, "rate": 0.82, "pj": 0.05, "verb": 0.1},
    "dash": {"src": [S("swish-bamboo-stick-weapon-swhoshes", f"swosh-{n:02d}.flac") for n in (28, 31, 32, 35, 41)], "lufs": -20, "rate": 0.9, "maxlen": 0.7, "verb": 0.06},
    "hit": {"src": [S("37-hitspunches/hits", f"hit{n:02d}.mp3.flac") for n in (1, 3, 5, 7, 9, 11, 13, 15, 17, 19)] + [S("impact/qubodupImpact", "qubodupImpactMeat0*.flac")], "lufs": -16, "max": 10, "tail": -45, "maxlen": 0.6, "gap": 0.025, "poly": 5, "prio": 2},
    "punch": {"src": [S("37-hitspunches/hits", f"hit{n:02d}.mp3.flac") for n in (2, 4, 6, 8, 10, 12)], "lufs": -17, "tail": -45, "maxlen": 0.5},
    "crit": {"src": [S("37-hitspunches/hits", f"hit{n:02d}.mp3.flac") for n in (20, 22, 24, 26, 28, 30)], "lufs": -13, "rate": 0.88, "tail": -45, "maxlen": 0.8, "prio": 3, "duck": 0.25},
    "block": {"src": [S("100-cc0-sfx-2", "sfx100v2_metal_hit_0*.ogg"), S("80-cc0-rpg-sfx", "metal_0*.ogg"), S("80-cc0-rpg-sfx", "blade_0*.ogg"), S("inventory-sound-effects/inventory_sound_effects", "metal-clash.wav")], "lufs": -16, "prio": 2, "verb": 0.2},
    "thud": {"src": [S("impact/qubodupImpact", "qubodupImpactStone.flac"), S("impact/qubodupImpact", "qubodupImpactWood.flac"), S("100-cc0-sfx-2", "sfx100v2_hit_0*.ogg"), S("80-cc0-rpg-sfx", "item_stone_0*.ogg")], "lufs": -18, "max": 8, "tail": -45},
    "playerHurt": {"src": [S("37-hitspunches/hits", f"hit{n:02d}.mp3.flac") for n in (31, 33, 35, 37)], "lufs": -14, "rate": 0.85, "tail": -45, "maxlen": 0.6, "prio": 4, "duck": 0.3},
    "splat": {"src": [S("8-wet-squish-slurp-impacts/impsplat", "impactsplat0*.mp3.flac")], "lufs": -18, "tail": -45, "maxlen": 0.8},
    "blub": {"src": [S(RPG + "/inventory", "bubble*.wav")], "lufs": -22},
    "jump": {"hp": 150, "src": [S(KEN, f"cloth{n}.ogg") for n in (1, 2, 3, 4)], "lufs": -25, "maxlen": 0.35, "pj": 0.06},
    "land": {"hp": 70, "src": [S(FX + "/Footsteps", f"Footstep_Dirt_0{n}.wav") for n in range(10)], "lufs": -21, "rate": 0.82, "pj": 0.05},
    "bow": {"src": [S("battle-sound-effects/battle_sound_effects", "Bow.wav")], "lufs": -19},
    "explosion": {"src": [S("2-high-quality-explosions/explosions", "explode*.wav")], "lufs": -12, "prio": 3, "duck": 0.4, "verb": 0.3},
    "magic": {"src": [S(FX, f"Spell_0{n}.wav") for n in (0, 1, 2, 4)] + [S(RPG + "/battle", "magic1.wav"), S("80-cc0-rpg-sfx", "spell_0*.ogg")], "lufs": -19, "maxlen": 1.6, "gap": 0.04, "verb": 0.3},
    "breakHit": {"src": [S("35-wooden-crackshitsdestructions/wood_impact", f"crack{n:02d}.mp3.flac") for n in range(1, 11)], "lufs": -15, "maxlen": 1.2, "tail": -45},
    # ── 몬스터 (3단계에서 역할별로 나눔) ──
    "gobYell": {"src": [S(FX, "Goblin_00.wav"), S(FX, "Goblin_02.wav"), S(FX, "Goblin_04.wav")], "lufs": -20, "maxlen": 1.6, "ref": 300},
    "gobGrunt": {"src": [S(FX, "Goblin_01.wav"), S(FX, "Goblin_03.wav")], "lufs": -21, "ref": 300},
    "growl": {"src": [S(RPG + "/NPC/gutteral beast", "mnstr*.wav")], "lufs": -19, "max": 10, "ref": 320},
    "bite": {"src": [S(RPG + "/NPC/beetle", "bite-small*.wav")], "lufs": -18},
    "bossRoar": {"src": [S(FX, "Dragon_Growl_0*.wav"), S("80-cc0-rpg-sfx", "creature_roar_0*.ogg")], "lufs": -11, "prio": 4, "duck": 0.5, "verb": 0.35, "ref": 600, "far": 2000},
    "enemyDie": {"src": [S("80-cc0-rpg-sfx", "creature_die_01.ogg"), S("80-cc0-rpg-sfx", "creature_hurt_0*.ogg")], "lufs": -18, "ref": 320},
    # ── 아이템 · 창 ──
    "coin": {"src": [S(FX, "Pickup_Gold_0*.wav")], "lufs": -21, "gap": 0.035, "bus": "ui", "pj": 0.05},
    "coinBig": {"src": [S(KEN, "handleCoins.ogg"), S("80-cc0-rpg-sfx", "item_coins_04.ogg"), S(RPG + "/inventory", "coin2.wav")], "lufs": -19, "bus": "ui"},
    "buy": {"src": [S("inventory-sound-effects/inventory_sound_effects", "sell_buy_item.wav"), S(KEN, "handleCoins2.ogg")], "lufs": -19, "bus": "ui"},
    "chest": {"src": [S(KEN, "creak1.ogg"), S(KEN, "creak2.ogg"), S("80-cc0-rpg-sfx", "lock_0*.ogg")], "lufs": -18},
    "click": {"src": [S("51-ui-sound-effects-buttons-switches-and-clicks", f"click{n}.wav") for n in (1, 2, 3)], "lufs": -26, "bus": "ui", "gap": 0.02, "verb": 0},
    "open": {"src": [S(FX, "Inventory_Open_00.wav"), S(KEN, "bookOpen.ogg"), S(KEN, "cloth2.ogg")], "lufs": -22, "bus": "ui", "verb": 0},
    "close": {"src": [S(KEN, "bookClose.ogg"), S(KEN, "cloth3.ogg")], "lufs": -23, "bus": "ui", "verb": 0},
    "error": {"src": [S("gui-sound-effects/GUI_Sound_Effects_by_Lokif", "negative*.wav")], "lufs": -22, "bus": "ui", "verb": 0},
    "levelup": {"src": [S(FX, "Jingle_Achievement_00.wav")], "lufs": -15, "bus": "ui", "duck": 0.6, "prio": 4},
    "death": {"src": [S(FX, "Jingle_Lose_00.wav")], "lufs": -15, "bus": "ui", "duck": 0.8, "prio": 5},
    "record": {"src": [S(FX, "Jingle_Win_00.wav")], "lufs": -16, "bus": "ui", "duck": 0.7, "maxlen": 6},
    # ── 발소리 (5단계: 땅 재질) ──
    "step_dirt": {"hp": 110, "src": [S(FX + "/Footsteps", f"Footstep_Dirt_0{n}.wav") for n in range(10)] + [S(KEN, f"footstep0{n}.ogg") for n in range(10)], "lufs": -27, "max": 12, "gap": 0.07, "pj": 0.05, "verb": 0.05},
    "step_grass": {"hp": 110, "src": [S(OWL + "/Footsteps", "gassy-footstep1.wav"), S(OWL + "/Footsteps", "grassy-footstep*.wav"), S("different-steps-on-wood-stone-leaves-gravel-and-mud", "leaves0*.ogg"), S("grass-foot-step-sounds-yo-frankie", "sfx_step_grass_*.flac")], "lufs": -27, "gap": 0.07, "verb": 0.03},
    "step_stone": {"hp": 110, "src": [S("different-steps-on-wood-stone-leaves-gravel-and-mud", "stone01.ogg"), S(OWL + "/Footsteps", "hard-footstep*.wav"), S(OWL + "/Footsteps", "step*.wav"), S("100-cc0-sfx-2", "sfx100v2_footstep_0*.ogg")], "lufs": -27, "gap": 0.07, "verb": 0.12},
    "step_wood": {"hp": 110, "src": [S("different-steps-on-wood-stone-leaves-gravel-and-mud", "wood0*.ogg"), S("100-cc0-sfx-2", "sfx100v2_footstep_wood_0*.ogg")], "lufs": -26, "gap": 0.07, "verb": 0.08},
    "step_water": {"hp": 110, "src": [S(FX + "/Footsteps", f"Footstep_Water_0{n}.wav") for n in range(8)] + [S("100-cc0-sfx-2", "sfx100v2_footstep_wet_0*.ogg")], "lufs": -24, "gap": 0.08, "maxlen": 0.6},
    "step_gravel": {"hp": 110, "src": [S("different-steps-on-wood-stone-leaves-gravel-and-mud", "gravel.ogg", split=1, gap=0.06), S("different-steps-on-wood-stone-leaves-gravel-and-mud", "mud02.ogg")], "lufs": -27, "gap": 0.07},
    # ── 부서지는 것 (5단계) ──
    "brk_wood": {"src": [S("35-wooden-crackshitsdestructions/wood_impact", f"impactwood{n:02d}.mp3.flac") for n in (1, 3, 7, 11, 14, 15, 23, 24)], "lufs": -15, "maxlen": 1.4, "tail": -45},
    "brk_glass": {"src": [S("100-cc0-sfx-2", "sfx100v2_glass_0*.ogg")], "lufs": -17},
    "brk_stone": {"src": [S("80-cc0-rpg-sfx", "stones_0*.ogg"), S("100-cc0-sfx-2", "sfx100v2_stones_0*.ogg")], "lufs": -17},
    "door_open": {"src": [S("door-open-door-close-set/qubodup-DoorSet/flac", "qubodup-DoorOpen0*.flac")], "lufs": -19, "max": 5},
    "door_close": {"src": [S("door-open-door-close-set/qubodup-DoorSet/flac", "qubodup-DoorClose0*.flac")], "lufs": -18, "max": 5},
    # ── 이어지는 소리 (6단계 환경음에서 구역 묶음으로 옮김) ──
    "loop_wind": {"src": [S("wind1", "wind2.wav")], "loop": 1, "lufs": -30, "bus": "amb", "group": "amb_wind", "fade": 1.2},
    "loop_cave": {"src": [S("loopable-dungeon-ambience", "dungeon_ambient_1_0.ogg")], "loop": 1, "stereo": 1, "lufs": -32, "bus": "amb", "group": "amb_cave", "fade": 1.5},
    "loop_drip": {"src": [S("dripping-water-loop", "atmosbasement.mp3_.flac")], "loop": 1, "stereo": 1, "lufs": -32, "bus": "amb", "group": "amb_cave", "fade": 1.5},
    "loop_swamp": {"src": [S("swamp-environment-audio", "swamp.ogg", t=(0, 75))], "loop": 1, "stereo": 1, "lufs": -30, "bus": "amb", "group": "amb_swamp", "fade": 1.5},
    "loop_crickets": {"src": [S(OWL + "/Ambience", "night-crickets-ambience-on-rural-property.wav", t=(0, 60))], "loop": 1, "lufs": -33, "bus": "amb", "group": "amb_night", "fade": 1.5},
    "thunder": {"src": [S("100-cc0-sfx-2", "sfx100v2_thunder_01.ogg")], "lufs": -16, "bus": "amb", "group": "amb_storm", "tail": -50, "verb": 0.2},
}
