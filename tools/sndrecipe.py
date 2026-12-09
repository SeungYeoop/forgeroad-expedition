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
    "gobYell": {"src": [S(FX, "Goblin_00.wav"), S(FX, "Goblin_02.wav"), S(FX, "Goblin_04.wav")], "lufs": -20, "maxlen": 1.6, "ref": 110, "far": 900},
    "gobGrunt": {"src": [S(FX, "Goblin_01.wav"), S(FX, "Goblin_03.wav")], "lufs": -21, "ref": 110, "far": 900},
    "growl": {"src": [S(RPG + "/NPC/gutteral beast", "mnstr*.wav")], "lufs": -19, "max": 10, "ref": 110, "far": 900},
    "bite": {"src": [S(RPG + "/NPC/beetle", "bite-small*.wav")], "lufs": -18},
    "bossRoar": {"src": [S(FX, "Dragon_Growl_0*.wav"), S("80-cc0-rpg-sfx", "creature_roar_0*.ogg")], "lufs": -11, "prio": 4, "duck": 0.5, "verb": 0.35, "ref": 600, "far": 2000},
    "enemyDie": {"src": [S("80-cc0-rpg-sfx", "creature_die_01.ogg"), S("80-cc0-rpg-sfx", "creature_hurt_0*.ogg")], "lufs": -18, "ref": 110, "far": 900},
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
    "loop_wind": {"src": [S("wind1", "wind2.wav", t=(0, 36))], "loop": 1, "lufs": -30, "bus": "amb", "group": "amb_wind", "fade": 1.2},
    "loop_cave": {"src": [S("loopable-dungeon-ambience", "dungeon_ambient_1_0.ogg", t=(0, 44))], "loop": 1, "stereo": 1, "lufs": -32, "bus": "amb", "group": "amb_cave", "fade": 1.5},
    "loop_drip": {"src": [S("dripping-water-loop", "atmosbasement.mp3_.flac")], "loop": 1, "stereo": 1, "lufs": -32, "bus": "amb", "group": "amb_cave", "fade": 1.5},
    "loop_swamp": {"src": [S("swamp-environment-audio", "swamp.ogg", t=(0, 40))], "loop": 1, "stereo": 1, "lufs": -30, "bus": "amb", "group": "amb_swamp", "fade": 1.5},
    "loop_crickets": {"src": [S(OWL + "/Ambience", "night-crickets-ambience-on-rural-property.wav", t=(0, 36))], "loop": 1, "lufs": -33, "bus": "amb", "group": "amb_night", "fade": 1.5},
    "thunder": {"src": [S("100-cc0-sfx-2", "sfx100v2_thunder_01.ogg")], "lufs": -16, "bus": "amb", "group": "amb_storm", "tail": -50, "verb": 0.2},
}

# ═══ 소리 계획 2~7단계 (2026-12-09 둘째 묶음) ═══
MED = "medieval-sound-effects-weapon-textures"
MEDI = "medieval-sound-effects-weapon-impacts"
FF = "fleshy-fight-sounds"
VOX = "voices-sound-effects-library/Wav"
C1, C2 = "80-cc0-creature-sfx", "80-cc0-creture-sfx-2"
HOR = "horror-sound-effects-library/Horror Sound Library/Wav"
JC = "jc-sounds-nature-ambient-pack-vol-1/Nature Ambient Pack Vol 1 - mp3"
FOD = "footsteps-on-different-surfaces/footsteps"
ZS = "zombie-skeleton-monster-voice-effects/Voice Effects Zombie-Skeleton-Monster Human Male"
WS = "40-cc0-water-splash-slime-sfx"
WD = "35-wooden-crackshitsdestructions/wood_impact"
FOL = "nature-sounds-pack/Nature Sounds Pack/Foliage"
GB = "goblins-sound-pack/goblins"
MY = "male-gruntyelling-sounds/yelling sounds"
MB = "monster-or-beast-sounds/Monsters or Beasts"
RN = "rpg-sound-pack/RPG Sound Pack/NPC"
ONE = {"tail": -45, "gap": 0.025, "poly": 5, "prio": 2, "max": 10}
# 위치 소리 기본 거리 (몬스터 목소리)
VX = {"ref": 110, "far": 900, "verb": 0.2, "max": 10, "pj": 0.05, "tail": -50}
# 바탕 환경음 (스테레오 · 길게 섞어 이음)
def BED(sid, path, t=(0, 32), lufs=-30, group=None, **o):
    return {"src": [S(sid, path, t=t)], "loop": 1, "stereo": 1, "lufs": lufs, "bus": "amb", "group": group, "fade": 2.0, "xf": 2.5, **o}

SOUNDS.update({
    # ── 2단계: 무기 무게별 휘두름 (192kHz 중세 무기 녹음) ──
    "swing_quick": {"hp": 150, "src": [S(MED, "Dagger Swing.wav", split=1, gap=0.1, thr=-30), S(MED, "Seax Swing.wav", split=1)], "lufs": -22, "max": 10, "gap": 0.03, "pj": 0.06, "verb": 0.06, "maxlen": 0.45},
    "swing_one": {"hp": 120, "src": [S(MED, "Katana Swing.wav", split=1), S(MED, "Sabre Swing.wav", split=1)], "lufs": -21, "max": 10, "gap": 0.03, "pj": 0.05, "verb": 0.07, "maxlen": 0.6},
    "swing_two": {"hp": 90, "src": [S(MED, "Axe Swing.wav", split=1, gap=0.1, thr=-30), S(MED, "Spear Swing.wav", split=1, gap=0.1, thr=-24)], "lufs": -19, "max": 10, "rate": 0.92, "pj": 0.05, "verb": 0.1, "maxlen": 0.9},
    "xbow": {"src": [S(MED, "Crossbow Shoot.wav", split=1)], "lufs": -19, "max": 6, "verb": 0.12},
    "bow": {"src": [S("battle-sound-effects/battle_sound_effects", "Bow.wav"), S(MED, "English Longbow Shoot.wav", split=1), S(MED, "Scythian Recurve Shoot.wav", split=1)], "lufs": -19, "max": 8, "verb": 0.12},
    # ── 2단계: 맞은 몸 재질 8가지 ──
    "hit_flesh": {"src": [S(FF, "punch_1a.wav"), S(FF, "sword-1a.wav"), S(FF, "hammer-1a.wav"), S(FF, "punch_alt-2a.wav"), S(FF, "piercing-1a.wav"), S("impact/qubodupImpact", "qubodupImpactMeat0*.flac"), S("37-hitspunches/hits", "hit0[1-9].mp3.flac")], "lufs": -16, "maxlen": 0.6, **ONE},
    "hit_armor": {"src": [S("metal-impact-sounds", "clink*.wav"), S("100-cc0-metal-and-wood-sfx", "metal_hit_0*.ogg"), S("10-impactshield-blocks", "impact.[1-6].ogg"), S("hit-sounds/Hits", "Metal Hit [1-4].wav")], "lufs": -16, "maxlen": 0.8, "verb": 0.22, **ONE},
    "hit_stone": {"src": [S("breaking-rock", "rock_break_0.ogg"), S("rockbreaking", "rock_breaking.flac", split=1, thr=-30), S("impact/qubodupImpact", "qubodupImpactStone.flac"), S("5-break-crunch-impacts/impcrunch", "impactcrunch0*.mp3.flac"), S("80-cc0-rpg-sfx", "stones_0*.ogg")], "lufs": -16, "maxlen": 0.8, "verb": 0.2, **ONE},
    "hit_bone": {"src": [S(HOR, "Bonecrack_0*.wav"), S("fleshy-bone-breaksnap-sfx", "Wet Break [1-5].wav"), S("deep-bone-crackbreak-sfx", "*.wav")], "lufs": -16, "maxlen": 0.7, **ONE},
    "hit_slime": {"src": [S(WS, "slime_0*.ogg"), S("8-wet-squish-slurp-impacts/impsplat", "impactsplat0*.mp3.flac"), S("break-pumpkin", "*.ogg")], "lufs": -17, "maxlen": 0.6, **ONE},
    "hit_plant": {"src": [S(WD, "crack0[1-6].mp3.flac"), S("impact/qubodupImpact", "qubodupImpactWood.flac"), S(FOL, "Foliage0[1-3].wav")], "lufs": -16, "maxlen": 0.7, **ONE},
    "hit_shell": {"hp": 150, "src": [S("7-eating-crunches", "crunch.*.ogg"), S("5-break-crunch-impacts/impcrunch", "impactcrunch0[1-3].mp3.flac"), S(RN + "/beetle", "bite-small*.wav")], "lufs": -16, "maxlen": 0.6, **ONE},
    "hit_spirit": {"src": [S("ice-electricity-magic/qubodupIceAndElectricitySpells", "qubodupElectricityDamage0*.flac"), S("wind-hit-time-morph", "qubodup-megaswosh*.wav"), S("shimmer-glitter-magic", "shimmer_1.flac"), S("80-cc0-rpg-sfx", "spell_0*.ogg")], "lufs": -18, "maxlen": 0.7, "verb": 0.3, **ONE},
    "block": {"lp": 15000, "src": [S(MEDI, "Dagger Norse Sword Blade on Blade.wav", split=1, thr=-30), S(MEDI, "Seax Katana Blade on Blade.wav", split=1, thr=-30), S(MEDI, "Mace Norse Sword Blade.wav", split=1, thr=-30), S("100-cc0-sfx-2", "sfx100v2_metal_hit_0*.ogg"), S("80-cc0-rpg-sfx", "blade_0*.ogg")], "lufs": -16, "prio": 2, "verb": 0.2, "maxlen": 0.9, "max": 10, "tail": -45},
    # ── 2단계: 주인공 목소리 ──
    "hero_hurt": {"src": [S("15-vocal-male-strainhurtpainjump-sounds", "slightscream-*.flac")], "lufs": -18, "max": 12, "maxlen": 0.75, "prio": 4, "verb": 0.08},
    "hero_die": {"src": [S("11-male-human-paindeath-sounds/player", "die1.wav"), S("11-male-human-paindeath-sounds/player", "die2.wav"), S("11-male-human-paindeath-sounds/player", "deathh.wav")], "duck": 0.6, "lufs": -15, "prio": 5, "verb": 0.15},
    "hero_effort": {"src": [S("generic-hero-effort-noises", "Valiant Genericus (Effort Noises).wav", split=1, thr=-35)], "lufs": -21, "max": 12, "maxlen": 0.6, "verb": 0.06},
    # ── 5단계: 땅 재질 발소리 · 착지 · 물 ──
    "step_grass": {"hp": 110, "src": [S(FOD + "/grass", "*.ogg"), S(OWL + "/Footsteps", "grassy-footstep*.wav"), S("nature-sounds-pack/Nature Sounds Pack/Footstep", "FootstepGrass0[1-3].wav"), S("grass-foot-step-sounds-yo-frankie", "sfx_step_grass_*.flac")], "lufs": -27, "gap": 0.07, "verb": 0.03, "max": 12, "maxlen": 0.4},
    "step_stone": {"hp": 110, "src": [S("fantozzis-footsteps-grasssand-stone/Fantozzi-footsteps/flac", "Fantozzi-Stone*.flac"), S(FOD + "/tile", "*.ogg"), S("different-steps-on-wood-stone-leaves-gravel-and-mud", "stone01.ogg"), S("100-cc0-sfx-2", "sfx100v2_footstep_0*.ogg")], "lufs": -27, "gap": 0.07, "verb": 0.12, "max": 12, "maxlen": 0.4},
    "step_wood": {"hp": 110, "src": [S(FOD + "/wood", "*.ogg"), S("different-steps-on-wood-stone-leaves-gravel-and-mud", "wood0*.ogg"), S("100-cc0-sfx-2", "sfx100v2_footstep_wood_0*.ogg")], "lufs": -26, "gap": 0.07, "verb": 0.08, "max": 12, "maxlen": 0.4},
    "step_gravel": {"hp": 110, "src": [S(FOD + "/gravel", "*.ogg"), S("different-steps-on-wood-stone-leaves-gravel-and-mud", "gravel.ogg", split=1, gap=0.06)], "lufs": -27, "gap": 0.07, "max": 12, "maxlen": 0.4},
    "step_sand": {"hp": 110, "src": [S("fantozzis-footsteps-grasssand-stone/Fantozzi-footsteps/flac", "Fantozzi-Sand*.flac"), S("water-splash-and-sand-footsteps", "sand_footsteps_0.mp3", split=1, gap=0.08, thr=-30)], "lufs": -27, "gap": 0.07, "max": 12, "maxlen": 0.45},
    "step_snow": {"hp": 110, "src": [S("4-dry-snow-steps/qubodup-snow_steps_dry", "*.flac"), S("42-snow-and-gravel-footsteps/Corsica_S-Walking_in_Snow", "Corsica_S-Walking_on_snow_covered_gravel_0*.flac")], "lufs": -27, "gap": 0.07, "max": 12, "maxlen": 0.5},
    "step_mud": {"hp": 110, "src": [S("different-steps-on-wood-stone-leaves-gravel-and-mud", "mud0*.ogg"), S("9-wet-snow-steps/qubodup-wet_snow_steps", "snow_step_wet-0[1-8].flac")], "lufs": -26, "gap": 0.07, "max": 12, "maxlen": 0.45},
    "step_metal": {"hp": 110, "src": [S("metal-footsteps-on-concrete", "metal_steps_*.wav"), S(FOD + "/metal", "*.ogg")], "lufs": -26, "gap": 0.07, "verb": 0.15, "max": 12},
    "step_water": {"hp": 110, "src": [S(FOD + "/water", "*.ogg"), S(FX + "/Footsteps", "Footstep_Water_0*.wav"), S("100-cc0-sfx-2", "sfx100v2_footstep_wet_0*.ogg")], "lufs": -24, "gap": 0.08, "maxlen": 0.6, "max": 12},
    "land_water": {"src": [S(WS, "splash_0[2389].ogg"), S("6-short-water-splashes/ezwa-water_splash", "water_splash-0[25].flac")], "lufs": -20, "maxlen": 0.8},
    "land_wood": {"hp": 70, "src": [S("impact/qubodupImpact", "qubodupImpactWood.flac"), S("fantasy-weapons-and-apparel-sfx-library/sfx", "boots-leather-jump-0*.wav")], "lufs": -21, "maxlen": 0.5},
    "swim": {"src": [S(WS, "splash_09.ogg"), S(WS, "splash_10.ogg"), S(WS, "splash_06.ogg"), S(WS, "splash_15.ogg"), S(FOD + "/water", "*.ogg")], "lufs": -24, "maxlen": 0.6, "max": 8},
    "splash_s": {"src": [S("6-short-water-splashes/ezwa-water_splash", "water_splash-0*.flac"), S(WS, "splash_0[238].ogg"), S(WS, "splash_1[234].ogg")], "lufs": -20, "maxlen": 1.0, "max": 10, "ref": 110, "far": 800},
    "splash_l": {"src": [S(WS, "splash_0[1457].ogg"), S(WS, "splash_11.ogg"), S("water-splashes/splash", "splash*.wav"), S("water-splash-and-sand-footsteps", "splash*_0.wav")], "lufs": -17, "maxlen": 1.6, "max": 8, "ref": 140, "far": 1000},
    "drip": {"src": [S("ambient-water-drips", "amb_waterdrip_*.flac"), S(HOR + "/Bloop Drip", "*.wav")], "lufs": -26, "max": 10, "ref": 80, "far": 700, "verb": 0.5},
    # ── 5단계: 풀 · 쇠사슬 · 부서짐 · 생물 ──
    "grass_rustle": {"hp": 300, "src": [S(FOL, "Foliage0*.wav")], "lufs": -26, "max": 6, "gap": 0.1, "ref": 60, "far": 600},
    "grass_cut": {"hp": 250, "src": [S(FOL, "Foliage0[4-6].wav")], "lufs": -22, "rate": 1.12, "max": 3, "ref": 80, "far": 700},
    "chain_creak": {"src": [S(KEN, "creak*.ogg"), S("fantasy-sound-effects-tinysized-sfx/sfx-cc0", "floor-creak-01.wav"), S("100-cc0-metal-and-wood-sfx", "keys_0[1-4].ogg")], "lufs": -25, "max": 8, "ref": 90, "far": 700},
    "brk_pot": {"src": [S("5-break-crunch-impacts/impcrunch", "impactcrunch0[45].mp3.flac"), S("breaking-bottle", "Bottle Break.wav")], "lp": 7000, "lufs": -16, "maxlen": 1.2, "tail": -45},
    "brk_squish": {"src": [S("break-pumpkin", "*.ogg"), S("8-wet-squish-slurp-impacts/impsplat", "impactsplat0[3-6].mp3.flac")], "lufs": -17, "maxlen": 0.8, "tail": -45},
    "brk_bone": {"src": [S(HOR, "Bonecrack_0*.wav"), S("fleshy-bone-breaksnap-sfx", "Wet Break [6-9].wav"), S("bones-2", "bones-2.wav", split=1, thr=-30)], "lufs": -16, "maxlen": 0.9, "tail": -45},
    "flap": {"src": [S("flap-splat-poo-yo-frankie", "bird_flap.flac"), S("dragon-flap-0", "dragonflap.wav")], "lufs": -22, "max": 6, "ref": 100, "far": 800},
    "scurry": {"src": [S("squeaky-rat/qubodupSqueakyRat", "qubodupSqueakyRat*.flac")], "lufs": -24, "max": 4, "rate": 1.15, "ref": 70, "far": 600, "maxlen": 0.6},
    "dig": {"src": [S("mining-pick", "Pick Hitting Rock.wav", split=1, thr=-30)], "lufs": -19, "max": 6},
    "fireball": {"src": [S("fireball-1", "*.wav"), S("8-magic-attacks", "04_Fire_explosion_04_medium.wav"), S("fire-evil-spell/spells", "Fire.aif")], "lufs": -17, "maxlen": 1.6, "verb": 0.25},
    "bell": {"src": [S("4-metal-dingsrings", "ding.*.ogg"), S("bell-dingschimes", "bell_ding*.wav")], "lufs": -18, "maxlen": 2.2, "verb": 0.4},
    # ── 5단계: 날씨 · 불 (이어지는 소리) ──
    "loop_rain": BED("rain-loopable", "1.ogg", t=(0, 26), lufs=-28, group="amb_rain", fade=1.5),
    "loop_rain_heavy": BED(JC + "/Weather", "AMB_Nature Pack Vol 1_Weather_Heavy Thunderstorm.mp3", t=(4, 40), lufs=-27, group="amb_storm", fade=1.5),
    "amb_desert": BED(JC + "/Weather", "AMB_Nature Pack Vol 1_Weather_Desert Wind.mp3", lufs=-29, group="amb_desert"),
    "loop_fire": BED(JC + "/Fire & Elemental", "AMB_Nature Pack Vol 1_ Fire & Elemental_Campfire Crackling.mp3", t=(2, 26), lufs=-26, group="amb_fire", fade=0.5, db=-2),
    "thunder": {"src": [S("100-cc0-sfx-2", "sfx100v2_thunder_01.ogg"), S("thunder-very-close-rain-01", "Thunder, Very Close, Rain, 01.wav"), S("8-magic-attacks", "18_Thunder_02.wav")], "duck": 0.3, "lufs": -16, "bus": "amb", "group": "amb_storm", "tail": -50, "verb": 0.2, "maxlen": 9},
    # ── 6단계: 구역 바탕 환경음 ──
    "amb_meadow": BED("park-ambiences", "park_ambience_birds.wav", t=(40, 72), group="amb_meadow"),
    "amb_forest": BED(JC + "/Forest Enviroments", "AMB_Nature Pack Vol 1_Forest Enviroments_Forest Day.mp3", group="amb_forest"),
    "amb_night": BED(JC + "/Forest Enviroments", "AMB_Nature Pack Vol 1_Forest Enviroments_Forest Night.mp3", group="amb_night2"),
    "amb_enchanted": BED(JC + "/Forest Enviroments", "AMB_Nature Pack Vol 1_Forest Enviroments_Enchanted Forest.mp3", group="amb_enchanted"),
    "amb_spooky": BED(JC + "/Forest Enviroments", "AMB_Nature Pack Vol 1_Forest Enviroments_Spooky Forest.mp3", group="amb_spooky"),
    "amb_canopy": BED(JC + "/Forest Enviroments", "AMB_Nature Pack Vol 1_Forest Enviroments_Rainforest Canopy.mp3", lufs=-31, group="amb_canopy"),
    "amb_pine": BED(JC + "/Forest Enviroments", "AMB_Nature Pack Vol 1_Forest Enviroments_Pine Forest .mp3", group="amb_pine"),
    "amb_autumn": BED(JC + "/Forest Enviroments", "AMB_Nature Pack Vol 1_Forest Enviroments_Autumn Forest.mp3", group="amb_autumn"),
    "amb_stream": BED(JC + "/Water Enviroments", "AMB_Nature Pack Vol 1_Water Enviroments_Mountain Stream.mp3", t=(0, 24), lufs=-31, group="amb_stream"),
    "amb_undriver": BED(JC + "/Water Enviroments", "AMB_Nature Pack Vol 1_Water Enviroments_ Underground River .mp3", lufs=-31, group="amb_undriver"),
    "amb_swamp2": BED(JC + "/Water Enviroments", "AMB_Nature Pack Vol 1_Water Enviroments_Swamp.mp3", group="amb_swamp2"),
    "amb_fog": BED(JC + "/Weather", "AMB_Nature Pack Vol 1_Weather_Fog.mp3", lufs=-31, group="amb_fog"),
    "amb_peak": BED(JC + "/Weather", "AMB_Nature Pack Vol 1_Weather_Mountain Peak.mp3", group="amb_peak"),
    "amb_snow": BED(JC + "/Weather", "AMB_Nature Pack Vol 1_Weather_Winter Wind.mp3", group="amb_snow"),
    "amb_embers": BED(JC + "/Fire & Elemental", "AMB_Nature Pack Vol 1_ Fire & Elemental_Dying Embers.mp3", t=(0, 24), lufs=-30, group="amb_embers"),
    "amb_wind_hi": BED("strong-wind-blowing", "strong wind blowing_0.mp3", t=(5, 37), lufs=-30, group="amb_windhi"),
    "amb_lava": BED("lava-loop", "LavaLoop.wav", t=(0, 19), lufs=-29, group="amb_lava"),
    "amb_steam": BED("steam-boiler-sound-loop", "generator_loop.wav", t=(0, 22), lufs=-32, group="amb_steam"),
    "amb_holy": BED("background-voices", "Temple Background.mp3", t=(0, 32), lufs=-32, group="amb_holy"),
    "amb_abyss": BED("4-atmospheric-ghostly-loops/atmosmoody", "atmoseerie01.mp3.flac", t=(0, 20), lufs=-31, group="amb_abyss"),
    "amb_eerie": BED("4-atmospheric-ghostly-loops/atmosmoody", "atmoseerie03.mp3.flac", t=(0, 20), lufs=-31, group="amb_eerie"),
    "amb_town": BED("crowd-shoutingspeaking-ambience", "crowd_shouting_0.ogg", t=(0, 30), lufs=-34, group="amb_town"),
    # ── 6단계: 가끔 나는 소리 ──
    "bird": {"src": [S("forest-bird-sounds/Forest Birds", "Forest Birds [1-9].wav"), S("ambient-bird-cricket-and-frog/amb_bird_cricket_frog", "amb_bird_*.flac"), S("bird-chirping-sounds", "birdchirping071414.wav")], "lufs": -26, "bus": "amb", "maxlen": 3.2, "max": 10, "ref": 300, "far": 1300, "verb": 0.15},
    "owl": {"src": [S("dark-forest-bird", "*.wav"), S("birdcricketfrog-and-mosquito-sounds/birdsCrickets", "birdNight.wav")], "lufs": -27, "bus": "amb", "maxlen": 3, "ref": 300, "far": 1400, "verb": 0.3},
    "frog": {"src": [S("ambient-bird-cricket-and-frog/amb_bird_cricket_frog", "amb_frog_1.flac"), S("birdcricketfrog-and-mosquito-sounds/birdsCrickets", "frog.wav")], "lufs": -26, "bus": "amb", "max": 6, "ref": 280, "far": 1100},
    "bubble": {"src": [S("bubble-sound-effects", "bubbles-single*.wav"), S(WS, "bubble_0*.ogg"), S(RPG + "/inventory", "bubble*.wav")], "lufs": -27, "bus": "amb", "max": 8, "ref": 240, "far": 900},
    "lava_pop": {"src": [S("lava-splash", "lava.flac"), S("acid-burn-sounds", "*.mp3")], "lufs": -24, "bus": "amb", "ref": 260, "far": 1000, "maxlen": 1.4},
    "smith": {"src": [S("smithing-sound", "hjm-smithing.wav", split=1, thr=-30), S("black-smith-sounds", "blacksmith_[1-4].wav"), S("blacksmiths-hammer", "blacksmithhammer.wav", split=1, thr=-30)], "lufs": -22, "bus": "amb", "max": 10, "maxlen": 1.4, "ref": 300, "far": 1300, "verb": 0.3},
    "steam": {"src": [S("steam-release-sounds", "steam hisses - Marker #*.wav"), S("metalsteam", "noise1.mp3")], "lufs": -25, "bus": "amb", "maxlen": 2.5, "ref": 280, "far": 1100},
    "whisper": {"src": [S("creepy-incoherent-chanting", "chant*.wav")], "lufs": -29, "bus": "amb", "maxlen": 3.5, "ref": 260, "far": 1000, "verb": 0.5},
    "chime": {"src": [S("bell-dingschimes", "bell_ding*.wav"), S("fantasy-sound-effects-tinysized-sfx/sfx-cc0", "chimes-wood-rattle.wav", t=(10, 40), split=1, thr=-28)], "lufs": -28, "bus": "amb", "maxlen": 3, "max": 8, "ref": 280, "far": 1200, "verb": 0.5},
    "rockfall": {"src": [S("cave-in", "*.ogg"), S("moving-boulder", "boulder_drop_0.ogg"), S("rockbreaking", "rock_breaking.flac", t=(0, 4))], "lufs": -24, "bus": "amb", "maxlen": 3, "ref": 300, "far": 1400, "verb": 0.5},
    # ── 3단계: 몬스터 목소리 (갈래 × 알아챔 · 공격 · 아픔 · 죽음) ──
    "vx_beast_alert": {"src": [S(RN + "/gutteral beast", "mnstr*.wav"), S(MB, "Beast Growl*.wav"), S("dog-snarl-grunt-grumble/dog", "dog-*.flac"), S(C1, "roar_0[12].ogg"), S(C2, "roar_0[456].ogg"), S("silent-beast-growls4", "*.mp3"), S("16-monster-growls", "*.ogg"), S("bear-growls/flac", "*.flac"), S("animal-or-beast-sounds/Beast or Animal", "Growl*.wav"), S("growl", "growl_0.flac")], "lufs": -19, "maxlen": 1.5, **VX, "max": 14},
    "vx_beast_attack": {"src": [S(C2, "attack_0*.ogg"), S(C1, "grunt_0*.ogg"), S(C2, "grunt_0[6-9].ogg"), S(C1, "troll_0*.ogg"), S(RN + "/ogre", "ogre*.wav")], "lufs": -20, "maxlen": 0.8, **VX, "max": 14},
    "vx_beast_hurt": {"src": [S(C1, "hurt_0*.ogg"), S("guttural-vocals/gutteral-beast", "hit-*.wav"), S("15-monster-gruntpaindeath-sounds/monster", "pain*.wav")], "lufs": -19, "maxlen": 0.7, **VX, "max": 12},
    "vx_beast_die": {"src": [S(C2, "die_0*.ogg"), S("guttural-vocals/gutteral-beast", "die-*.wav"), S("15-monster-gruntpaindeath-sounds/monster", "death*.wav"), S(MB, "Dieing Beast.wav")], "lufs": -18, "maxlen": 1.4, **VX},
    "vx_small_alert": {"src": [S(VOX + "/Small Creature", "SmallCreature2_*.wav"), S("small-pest-aliencreature/level", "taunt.wav")], "lufs": -21, "maxlen": 1.0, **VX},
    "vx_small_attack": {"src": [S(C1, "cute_0*.ogg"), S("small-pest-aliencreature/level", "jump.wav")], "lufs": -22, "maxlen": 0.5, **VX},
    "vx_small_hurt": {"src": [S("small-pest-aliencreature/level", "pain*.wav"), S(VOX + "/Small Creature", "SmallCreature3_*.wav"), S("squeaky-rat/qubodupSqueakyRat", "qubodupSqueakyRatPain.flac")], "lufs": -21, "maxlen": 0.6, **VX},
    "vx_small_die": {"src": [S("small-pest-aliencreature/level", "death*.wav"), S(MB, "Dieing pixie.wav")], "lufs": -20, "maxlen": 1.2, **VX},
    "vx_bird_alert": {"src": [S("crow-caw", "crow_caw.wav"), S("crows-singing", "Crows.ogg", split=1, thr=-30), S("bat-screeches/flac", "*.flac"), S("evil-screech-1", "*.ogg")], "lufs": -20, "maxlen": 1.0, **VX},
    "vx_reptile_alert": {"hp": 200, "src": [S(C1, "spit_0*.ogg"), S(C1, "breath.ogg"), S(C2, "breath_02.ogg"), S(C1, "nose.ogg")], "lufs": -21, "maxlen": 0.8, **VX},
    "vx_reptile_hurt": {"src": [S(VOX + "/Dinosaur", "Dinosaur_*.wav")], "lufs": -20, "maxlen": 0.9, **VX},
    "vx_frog_alert": {"src": [S("ambient-bird-cricket-and-frog/amb_bird_cricket_frog", "amb_frog_1.flac"), S("mutant-frog", "mutant_frog-*.ogg")], "lufs": -21, "maxlen": 0.9, **VX},
    "vx_gob_alert": {"src": [S("goblin-scream", "Goblin Scream.wav"), S(FX, "Goblin_0[024].wav"), S(GB, "goblin-3.wav"), S(GB, "goblin-12.wav"), S(GB, "goblin-4.wav"), S(GB, "goblin-15.wav"), S(GB, "goblin-9.wav")], "lufs": -19, "maxlen": 1.4, **VX},
    "vx_gob_attack": {"src": [S(GB, "goblin-[125678].wav"), S(GB, "goblin-1[0134].wav"), S(FX, "Goblin_0[13].wav")], "lufs": -20, "maxlen": 0.6, **VX, "max": 12},
    "vx_gob_hurt": {"src": [S(VOX + "/Orc", "Orc_[0-2]*.wav")], "lufs": -20, "maxlen": 0.7, "rate": 1.25, **VX},
    "vx_gob_die": {"src": [S("goblin-death", "Goblin Death.wav"), S(FX, "Goblin_00.wav")], "lufs": -19, "maxlen": 1.4, **VX},
    "vx_human_alert": {"src": [S(ZS, "humanYell*.wav"), S(MY, "2yell*.wav")], "lufs": -19, "maxlen": 1.2, **VX, "max": 12},
    "vx_human_attack": {"src": [S(MY, "3grunt*.wav"), S(MY, "1yell*.wav")], "lufs": -20, "maxlen": 0.7, **VX, "max": 12},
    "vx_human_hurt": {"src": [S("11-male-human-paindeath-sounds/player", "pain*.wav")], "lufs": -19, "maxlen": 0.7, **VX},
    "vx_human_die": {"src": [S(ZS, "humanDeath*.wav"), S(VOX + "/Human", "Human_DyingBreath_*.wav")], "lufs": -18, "maxlen": 1.6, **VX},
    "vx_insect_alert": {"hp": 150, "src": [S(C1, "bug_0*.ogg"), S(C2, "bug_*.ogg"), S("chitter", "*.wav"), S("spider-chattering", "*.wav", split=1, thr=-30), S("space-creature-sfx-pack", "space_creature_alert0*.wav")], "lufs": -22, "maxlen": 0.7, **VX, "max": 14},
    "vx_insect_hurt": {"hp": 150, "src": [S("insect-or-alien-scream-short", "*.flac"), S("insect-or-alien-scream", "*.flac"), S("space-creature-sfx-pack", "space_creature_pain0*.wav")], "lufs": -21, "maxlen": 0.7, **VX},
    "vx_insect_die": {"src": [S("7-eating-crunches", "crunch.*.ogg")], "lufs": -19, "maxlen": 0.7, **VX},
    "vx_slime_alert": {"src": [S(RN + "/slime", "*.wav"), S("slimy-monster-or-murder-sounds9", "*.mp3")], "lufs": -21, "maxlen": 0.8, **VX},
    "vx_slime_attack": {"src": [S("slime-monster/qubodupSlimeMonster", "qubodupSlimeMonster-attack1.flac"), S(C2, "slime_0*.ogg")], "lufs": -20, "maxlen": 0.6, **VX},
    "vx_slime_hurt": {"src": [S("slime-monster/qubodupSlimeMonster", "qubodupSlimeMonster-damage*.flac"), S(WS, "slime_1*.ogg"), S("10-slimewater-monsterwater", "*.ogg")], "lufs": -20, "maxlen": 0.6, **VX},
    "vx_slime_die": {"src": [S("8-wet-squish-slurp-impacts/impsplat", "impactsplat0*.mp3.flac"), S("break-pumpkin", "*.ogg")], "lufs": -18, "maxlen": 0.9, **VX},
    "vx_stone_alert": {"src": [S("moving-boulder", "move_boulder_0.ogg"), S(RN + "/giant", "giant*.wav")], "lufs": -19, "maxlen": 1.0, **VX},
    "vx_stone_hurt": {"src": [S("breaking-rock", "rock_break_0.ogg"), S("80-cc0-rpg-sfx", "stones_0*.ogg"), S("5-break-crunch-impacts/impcrunch", "impactcrunch0[45].mp3.flac")], "lufs": -18, "maxlen": 0.7, **VX},
    "vx_stone_die": {"src": [S("rockbreaking", "rock_breaking.flac", split=1, thr=-30), S("moving-boulder", "boulder_drop_0.ogg")], "lufs": -16, "maxlen": 1.5, **VX},
    "vx_ghost_alert": {"src": [S("ghost-monster-voice-moaning-growling/qubodup-GhostMoans/wav", "qubodup-GhostMoan0*.wav"), S("ghost", "ghost.wav"), S(RN + "/shade", "shade1[0-3].wav"), S(MB, "Spirit Shout.wav")], "lufs": -21, "maxlen": 1.8, **VX, "verb": 0.4},
    "vx_ghost_attack": {"src": [S(RN + "/shade", "shade[1-5].wav"), S(RN + "/shade", "shade1[45].wav")], "lufs": -21, "maxlen": 0.8, **VX, "verb": 0.4},
    "vx_ghost_die": {"src": [S(MB, "Children Spirit Sounds.wav", t=(0, 2)), S(MB, "Dieing pixie.wav"), S("ghostmonster-sounds", "*.mp3", t=(0, 2))], "lufs": -19, "maxlen": 1.8, **VX, "verb": 0.5},
    "vx_bone_alert": {"src": [S(ZS, "zombieYell*.wav")], "lufs": -20, "maxlen": 0.8, "rate": 0.95, **VX, "max": 12},
    "vx_bone_hurt": {"src": [S(HOR, "Bonecrack_0*.wav"), S(FOD + "/bones", "[0-9].ogg")], "lufs": -19, "maxlen": 0.6, **VX},
    "vx_bone_die": {"src": [S(ZS, "zombieDeath*.wav"), S("fleshy-bone-breaksnap-sfx", "Wet Break [6-9].wav")], "lufs": -18, "maxlen": 1.0, **VX},
    "vx_plant_alert": {"src": [S(KEN, "creak*.ogg"), S("fantasy-sound-effects-tinysized-sfx/sfx-cc0", "floor-creak-01.wav"), S("100-cc0-metal-and-wood-sfx", "wood_squeak_0*.ogg")], "lufs": -21, "maxlen": 0.9, **VX},
    "vx_plant_attack": {"hp": 250, "src": [S(FOL, "Foliage0*.wav")], "lufs": -21, "maxlen": 0.7, **VX},
    "vx_plant_hurt": {"src": [S(WD, "crack0[7-9].mp3.flac"), S(WD, "crack10.mp3.flac")], "lufs": -19, "maxlen": 0.6, **VX},
    "vx_plant_die": {"src": [S(WD, "impactwood0[2456].mp3.flac")], "lufs": -17, "maxlen": 1.2, **VX},
    "vx_water_alert": {"src": [S(C1, "burble_0*.ogg"), S(C1, "burp_0*.ogg"), S("bubble-sound-effects", "bubbles-single*.wav")], "lufs": -21, "maxlen": 0.9, **VX},
    "vx_water_die": {"src": [S(WS, "splash_0[147].ogg")], "lufs": -18, "maxlen": 1.2, **VX},
    "vx_mech_alert": {"src": [S("100-cc0-metal-and-wood-sfx", "metal_spring_0*.ogg"), S("100-cc0-metal-and-wood-sfx", "metal_open_01.ogg"), S("7-mechanical-clicks-and-buzzes/mechanical", "*.flac"), S("ticking-clock", "ticking clock - tick*.wav")], "lufs": -21, "maxlen": 0.9, **VX},
    "vx_mech_attack": {"src": [S("100-cc0-metal-and-wood-sfx", "tools_0*.ogg"), S("robotic-mechanic-step-sounds/robotic", "robot*.wav")], "lufs": -20, "maxlen": 0.6, **VX},
    "vx_mech_hurt": {"src": [S("100-cc0-metal-and-wood-sfx", "metal_sheet_0*.ogg"), S("metal-impact-sounds", "clink*.wav")], "lufs": -19, "maxlen": 0.6, **VX},
    "vx_mech_die": {"src": [S("100-cc0-metal-and-wood-sfx", "metal_falling_0*.ogg"), S("100-cc0-metal-and-wood-sfx", "metal_slam_01.ogg")], "lufs": -17, "maxlen": 1.6, **VX},
})

# ── 7단계: 기술 · 마법 · 창 (합성이던 이름들) ──
COIN = "coins-sound-effects-library/Wav"
FW = "fantasy-weapons-and-apparel-sfx-library/sfx"
SOUNDS.update({
    "lightning": {"src": [S("ice-electricity-magic/qubodupIceAndElectricitySpells", "qubodupElectricityDamage0*.flac"), S("electricity-sound-effects-0", "spark.wav"), S("8-magic-attacks", "18_Thunder_02.wav"), S("electricity-game-sound-pack", "hit.wav")], "duck": 0.2, "lufs": -16, "maxlen": 1.4, "verb": 0.25, "prio": 2},
    "portal": {"src": [S("teleport", "172206__fins__teleport.wav"), S("portal-sound/PortalSFX", "porta.ogg"), S("teleport-spell", "teleport.wav"), S("4-space-portal-sounds", "[12].mp3")], "lufs": -18, "maxlen": 2.6, "verb": 0.35, "prio": 3},
    "buff": {"src": [S("8-heals-and-buffs-sfx", "16_Atk_buff_04.wav"), S("8-heals-and-buffs-sfx", "17_Def_buff_01.wav"), S("magic-shield", "Magic Shield.wav")], "lufs": -18, "maxlen": 1.8, "verb": 0.3},
    "heal": {"src": [S("8-heals-and-buffs-sfx", "02_Heal_02.wav"), S("3-heal-spells", "healspell*.aif"), S("cure-magic", "Cure[1-4].wav")], "lufs": -18, "maxlen": 2.0, "verb": 0.3},
    "ice": {"src": [S("ice-spells", "*.wav"), S("freeze-spell-0", "freeze.wav"), S("ice-electricity-magic/qubodupIceAndElectricitySpells", "qubodupIceDamage0[12].flac"), S("ice-breakingshattering/IceShatters", "LedasLuzta*.ogg")], "lufs": -17, "maxlen": 1.6, "verb": 0.25},
    "shoot": {"src": [S("magic-missiles", "Magic Missiles.wav", split=1, thr=-30), S("8-magic-attacks", "25_Wind_01.wav"), S("magic-spell-sfx", "magical_[26].ogg")], "lufs": -19, "maxlen": 1.0, "verb": 0.2},
    "perfectDodge": {"src": [S("wind-hit-time-morph", "qubodup-slomo1.wav"), S("wind-hit-time-morph", "qubodup-megaswosh2.wav")], "lufs": -16, "prio": 4, "verb": 0.3},
    "charge": {"src": [S("8-magic-attacks", "45_Charge_05.wav"), S("electricity-game-sound-pack", "charge.wav")], "lufs": -19, "maxlen": 1.6, "verb": 0.25},
    "warn": {"src": [S("4-metal-dingsrings", "ding.4.ogg"), S("metal-impact-sounds", "bing1.wav")], "lufs": -20, "db": -5, "gap": 0.25, "maxlen": 0.8, "verb": 0.3, "prio": 3, "ref": 140, "far": 1000},
    "bigTell": {"src": [S("4-metal-dingsrings", "ding.[12].ogg")], "duck": 0.15, "lufs": -17, "rate": 0.85, "maxlen": 1.6, "verb": 0.4, "prio": 4},
    # 창 · 가방 · 돈 (가죽 · 쇠 · 동전 실제 녹음)
    "open": {"src": [S(FW, "quiver-leather-squeeze-0[1-5].wav"), S(KEN, "bookOpen.ogg")], "lufs": -23, "bus": "ui", "verb": 0, "maxlen": 0.6},
    "close": {"src": [S(FW, "belt-buckle-0[2-5].wav"), S(KEN, "bookClose.ogg")], "lufs": -24, "bus": "ui", "verb": 0, "maxlen": 0.6},
    "coin": {"src": [S(COIN + "/Coins_Single", "*.wav")], "lufs": -22, "gap": 0.035, "bus": "ui", "pj": 0.05, "max": 10, "maxlen": 0.6},
    "coinBig": {"src": [S(COIN + "/Coins_Few", "*.wav"), S(COIN + "/Coins_Several", "*.wav")], "lufs": -19, "bus": "ui", "max": 8, "maxlen": 1.2},
    "buy": {"src": [S(COIN + "/Coins_Pouring", "*.wav"), S("inventory-sound-effects/inventory_sound_effects", "sell_buy_item.wav")], "lufs": -19, "bus": "ui", "max": 6, "maxlen": 1.2},
    "equip": {"src": [S(FW, "seax-sheathe-0*.wav"), S(FW, "knife-sheathe-0*.wav")], "lufs": -21, "bus": "ui", "verb": 0, "maxlen": 0.7},
    "page": {"src": [S("book-pages", "Flipping Through Book.wav", split=1, thr=-30)], "db": -3, "lufs": -24, "bus": "ui", "verb": 0, "maxlen": 0.5, "group": "core"},
    "anvil": {"src": [S("smithing-sound", "hjm-smithing.wav", split=1, thr=-30), S("blacksmiths-hammer", "blacksmithhammer.wav", split=1, thr=-30), S("33-metal-clang-sounds-cast-iron-pans", "cast iron clangs - Marker #[1-6].wav")], "lufs": -17, "max": 8, "maxlen": 1.4, "verb": 0.3},
    "door_stone": {"src": [S("stone-door", "stone_door.ogg")], "lufs": -18, "verb": 0.4},
})
SOUNDS["pickup"] = {"src": [S(FW, "quiver-leather-squeeze-0[6-9].wav"), S(FW, "quiver-leather-squeeze-1[0-5].wav")], "lufs": -22, "bus": "ui", "verb": 0, "maxlen": 0.5, "max": 8}

# ── 묶음 나누기 (9단계: 시작할 때 다 받지 않게) ──
#   core: 창 · 주인공 전투 · 타격 · 발소리 (바로) / fx: 몬스터 목소리 · 기술 · 반응 (core 다음에) / spots: 환경 가끔 소리 (처음 쓸 때)
FX_GROUP = {"lightning", "portal", "buff", "heal", "ice", "shoot", "charge", "fireball", "bell", "dig", "flap", "scurry", "brk_pot",
            "brk_squish", "brk_bone", "grass_rustle", "grass_cut", "chain_creak", "swim", "splash_l", "drip", "anvil", "door_stone",
            "bossRoar", "gobYell", "gobGrunt", "growl", "bite", "explosion", "page", "record", "levelup", "door_open", "door_close", "brk_stone"}
SPOTS = {"bird", "owl", "frog", "bubble", "lava_pop", "smith", "steam", "whisper", "chime", "rockfall"}
for _n, _R in SOUNDS.items():
    if _R.get("group"):
        continue
    if _n.startswith("vx_") or _n in FX_GROUP:
        _R["group"] = "fx"
    elif _n in SPOTS:
        _R["group"] = "spots"
SOUNDS["whisper"].update({"max": 4, "maxlen": 3})

# ── 4단계: 보스 24 — 목소리 집안 10가지 × 큰 울부짖음 (깊고 긴 녹음) ──
BX = {"ref": 600, "far": 2200, "verb": 0.35, "prio": 4, "duck": 0.45, "max": 8, "pj": 0.04, "group": "boss", "tail": -50}
SOUNDS.update({
    "bx_beast": {"src": [S("big-scary-troll-sounds", "troll-roars_0.ogg", split=1, gap=0.25, thr=-30), S("cc0-deep-monster-roar", "monster_roar.wav", t=(0, 3.4)), S(MB, "Beast Growl [34].wav"), S("wolf-monster-sound", "wolf_monster_6.mp3"), S("monster-snarls", "monster-snarl-attack.ogg", split=1, gap=0.25, thr=-30)], "lufs": -13, "maxlen": 2.6, **BX},
    "bx_dragon": {"src": [S(FX, "Dragon_Growl_0*.wav"), S(VOX + "/Dinosaur", "Dinosaur_0[0-9].wav"), S("80-cc0-rpg-sfx", "creature_roar_0*.ogg")], "lufs": -13, "maxlen": 2.8, **BX},
    "bx_demon": {"src": [S(MB, "Demon Growl.wav", t=(0, 2.6)), S(VOX + "/Demon", "Demon_0[0-6].wav"), S("osare-minotaur-sounds", "mino1.wav", split=1, gap=0.25, thr=-30)], "lufs": -13, "maxlen": 2.6, **BX},
    "bx_insect": {"src": [S("insect-or-alien-scream", "*.flac"), S("space-creature-sfx-pack", "space_creature_alert0*.wav"), S("space-creature-sfx-pack", "space_creature_attack0[01].wav")], "lufs": -14, "maxlen": 2.4, **BX},
    "bx_ghost": {"src": [S("ghostmonster-sounds", "Ghostmonster sounds_0.mp3", split=1, gap=0.25, thr=-30), S("ghost-monster-voice-moaning-growling/qubodup-GhostMoans/wav", "qubodup-GhostMoan0[1-4].wav"), S(HOR, "Laugh_Evil_0*.wav")], "lufs": -15, "maxlen": 2.8, **BX, "verb": 0.5},
    "bx_bird": {"src": [S("evil-screech-1", "*.ogg"), S("high-pitch-scream-sounds2", "high_pitch_scream.mp3"), S("bat-screeches/flac", "*.flac")], "lufs": -15, "maxlen": 2.2, "rate": 0.8, **BX},
    "bx_hag": {"src": [S(HOR, "Laugh_Evil_0*.wav"), S(VOX + "/Human", "Human_Evil_0*.wav")], "lufs": -15, "maxlen": 2.6, **BX},
    "bx_knight": {"src": [S(VOX + "/Human", "Human_Evil_1*.wav"), S(MY, "3yell1[0-6].wav"), S(MY, "3yell[2-7].wav")], "lufs": -14, "maxlen": 2.2, "rate": 0.88, **BX},
    "bx_stone": {"src": [S("rockbreaking", "rock_breaking.flac", t=(0, 3)), S(RN + "/giant", "giant*.wav"), S("moving-boulder", "move_boulder_0.ogg"), S("cave-in", "*.ogg", t=(0, 3))], "lufs": -13, "maxlen": 2.6, "rate": 0.85, **BX},
    "bx_plant": {"src": [S(HOR, "Monster_0[0-4].wav"), S("monster-snarls", "monster-snarls_0.ogg", split=1, gap=0.25, thr=-30), S(KEN, "creak*.ogg")], "lufs": -14, "maxlen": 2.6, **BX},
})
