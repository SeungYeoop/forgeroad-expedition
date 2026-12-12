// 아이템·재료 아이콘
import { fuseDefOf } from "../fusion/defs.js";
import * as GATES from "../gates.js";
import * as IT from "../items.js";
import * as VFX from "../vfx.js";
import * as ATMO from "../atmo.js";
import * as CHS from "../chests.js";
import * as ICON from "../icons.js";
import * as HERO from "../hero.js";
import * as LT from "../loot.js";
import { R, elColor } from "./base.js";

// ── 아이콘 ───────────────────────────────────────────
const KIND_ICON = {
  spin: "blades", dash: "shadowdash", slam: "shockwave", launch: "fissure", wave: "shockwave", rapid: "blades", tele: "shadowdash",
  iaido: "vampstrike", parry: "heal", leap: "shockwave", hook: "vampstrike", shout: "berserk", focus: "berserk", crack: "fissure",
  fan: "blades", beam: "lightning", trap: "fissure", execute: "vampstrike", frenzy: "shadowdash", boomer: "blades", gear: "berserk",
  proj: "fireburst", orbit: "blades", stream: "fireburst", meteor: "fireburst", nova: "iceWave", wall: "iceWave", slowOrb: "iceWave",
  sky: "lightning", chain: "lightning", field: "fissure", tornado: "iceWave", gust: "shockwave", updraft: "shockwave", boulder: "fissure",
  quake: "fissure", grab: "fissure", debuff: "vampstrike", healLight: "heal", flash: "heal", pillars: "lightning", drain: "vampstrike", vortex: "shadowdash",
};

function srcIconFor(it) {
  if (!it) return null;
  const p = it.tier === 0 ? it.id : it.primary;
  const k = IT.BASE[p]?.kind;
  if (k === "weapon") return `w_${IT.weaponArch(p)[0]}`;
  if (k === "armor") return `icon_a_${IT.armorArch(p)[0]}`;
  if (k === "rune") return "fr_rune";
  const a = IT.actOf(p);
  return `icon_s_${KIND_ICON[a?.k] ?? "shockwave"}`;
}

function recolor(scene, src, dst, tint, amt, size = 20) {
  const tex = scene.textures;
  if (!tex.exists(src)) return !1;
  const img = tex.get(src).getSourceImage();
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = !1;
  const sw = img.width, sh = img.height;
  const fr = tex.get(src).get(0);
  const fw = fr?.width ?? sw, fh = fr?.height ?? sh;
  const sc = Math.min(1, size / Math.max(fw, fh));
  g.drawImage(img, fr?.cutX ?? 0, fr?.cutY ?? 0, fw, fh, Math.round((size - fw * sc) / 2), Math.round((size - fh * sc) / 2), Math.round(fw * sc), Math.round(fh * sc));
  if (tint != null && amt > 0) {
    const d = g.getImageData(0, 0, size, size);
    const tr = (tint >> 16) & 255, tg = (tint >> 8) & 255, tb = tint & 255;
    for (let i = 0; i < d.data.length; i += 4) {
      if (!d.data[i + 3]) continue;
      const r = d.data[i], gg = d.data[i + 1], b = d.data[i + 2];
      const L = (r * 0.3 + gg * 0.59 + b * 0.11) / 255;
      if (L < 0.14) continue;
      const k = Math.min(1.2, 0.3 + L * 1.1);
      d.data[i] = Math.min(255, r * (1 - amt) + tr * k * amt);
      d.data[i + 1] = Math.min(255, gg * (1 - amt) + tg * k * amt);
      d.data[i + 2] = Math.min(255, b * (1 - amt) + tb * k * amt);
    }
    g.putImageData(d, 0, 0);
  }
  tex.exists(dst) && tex.remove(dst);
  tex.addCanvas(dst, c);
  return !0;
}

export function makeSlotIcon(scene, key, it) {
  if (!it) {
    recolor(scene, "icon_lock", key, null, 0);
    return;
  }
  if (key.startsWith("icon_s_")) return void ICON.composeIcon(scene, key, it, elColor, 20);
  return void ICON.composeIcon(scene, key, it, elColor, 24);
  const src = srcIconFor(it);
  const kind = IT.BASE[it.tier === 0 ? it.id : it.primary]?.kind;
  recolor(scene, src, key, it.el ? elColor(it.el) : kind === "magic" ? 0x9ab0ff : null, it.el ? 0.55 : 0);
}

// 융합석 아이콘 (2026-11-29): 푸른 결정 셋 + 안쪽 빛 (칸 아이콘 22px)
let STONE_UID = 0;

export const isStone = (it) => it?.kind === "stone";

// 겹쳐 쌓이는 아이템: 융합석 · 몬스터 전리품 (같은 종류끼리 한 칸, 2026-11-29)
export const stackable = (it) => isStone(it) || LT.isLoot(it);

export const sameStack = (a, b) => !!(a && b && ((isStone(a) && isStone(b)) || (LT.isLoot(a) && LT.isLoot(b) && a.lid === b.lid)));

export const stackIn = (list, it) => (stackable(it) ? list.find((x) => sameStack(x, it) && (x.count ?? 1) < (isStone(x) ? 1e9 : LT.STACK_MAX)) : null);

// 정렬할 때 나뉜 묶음을 합친다 (한 묶음 한도 안에서 앞 묶음부터 채움). list를 바로 고치고 돌려준다
export function mergeStacks(list) {
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!stackable(a)) continue;
    const cap = isStone(a) ? 1e9 : LT.STACK_MAX;
    for (let j = i + 1; j < list.length && (a.count ?? 1) < cap; j++) {
      const b = list[j];
      if (!sameStack(a, b)) continue;
      const mv = Math.min(b.count ?? 1, cap - (a.count ?? 1));
      a.count = (a.count ?? 1) + mv, b.count = (b.count ?? 1) - mv;
      b.count <= 0 && (list.splice(j, 1), j--);
    }
  }
  return list;
}
export const mkStone = (n = 1) => ({ ...IT.BASE.STONE, tier: 0, grade: 1, count: Math.max(1, n | 0), uid: `stone_${++STONE_UID}` });

function stoneIconTex(scene) {
  const key = "fz_stone_ic";
  if (scene.textures.exists(key)) return key;
  const S = 22, cv = scene.textures.createCanvas(key, S, S), c = cv.getContext();
  const px = (x, y, col) => ((c.fillStyle = col), c.fillRect(x, y, 1, 1));
  const crystal = (cx, base, h, w, lean) => {
    for (let j = 0; j < h; j++) {
      const t = j / h, hw = w * (j < h * 0.7 ? 1 : (1 - t) / 0.3), xc = cx + lean * t;
      for (let i = -Math.ceil(hw); i <= Math.ceil(hw); i++) {
        if (Math.abs(i) > hw + 0.2) continue;
        const u = i / Math.max(1, hw);
        const edge = Math.abs(i) >= Math.ceil(hw) - 0.01;
        px(Math.round(xc + i), base - j, edge ? "#163852" : u < -0.35 ? "#d8f6ff" : u < 0.25 ? "#7cc8ee" : "#3c86b4");
      }
    }
  };
  crystal(7, 19, 10, 2.6, -2), crystal(15, 19, 9, 2.4, 2), crystal(11, 20, 16, 3.4, 0);
  for (const [x, y] of [[10, 9], [10, 10], [11, 8]]) px(x, y, "#ffffff");
  for (let i = 3; i < 19; i++) px(i, 21, "#0e2232");
  cv.refresh();
  scene.textures.exists("fz_stone_ic2") || scene.textures.addCanvas("fz_stone_ic2", cv.getSourceImage());
  return key;
}

export function itemIcon(scene, it) {
  if (isStone(it)) return (stoneIconTex(scene), "fz_stone_ic2");
  if (LT.isLoot(it)) return LT.lootIcon(scene, it.lid);
  if (it.tier === 0 && scene.textures.exists(`fi_${it.id}`)) return ICON.tierIcon(scene, it.id, it.grade, !1);
  { const FD = fuseDefOf(it); if (FD && FD.beh !== "ssbook" && FD.beh !== "aabook") return ICON.fusedIcon(scene, it, FD); }
  const key = `fr_ic_${it.uid}`;
  if (!scene.textures.exists(key)) makeSlotIcon(scene, key, it);
  return key;
}

// 알비온식 칸 아이콘 (바탕판 없음)
export function albIcon(scene, it) {
  if (isStone(it)) return stoneIconTex(scene);
  if (LT.isLoot(it)) return LT.lootIcon(scene, it.lid);
  if (it.tier === 0 && scene.textures.exists(`fa_${it.id}`)) return ICON.tierIcon(scene, it.id, it.grade, !0);
  if (it.tier === 0 || !it.primary) return itemIcon(scene, it);
  // 5단계 새 융합: 한 물건 그림 (fusion/defs.js)
  const FD = fuseDefOf(it);
  if (FD && FD.beh !== "ssbook" && FD.beh !== "aabook") return ICON.fusedIcon(scene, it, FD); // 스킬+스킬 · 방어구+방어구는 두 기술 그림을 겹친 옛 그림 그대로
  return ICON.composeBare(scene, `fr_ab_${it.uid}`, it, elColor);
}

export const rarityColor = (it) => IT.RARITY_COL[IT.RARITY_OF(it)];

// 희귀도 테두리 텍스처 (크기 s × s, 2026-11-28): 일반 회색 얇은 사각 · 고급 초록 모서리 꺾쇠 · 희귀 파랑 리벳 4개 · 영웅 보라 팔각 + 위 보석 · 전설 금 장식 틀 + 소용돌이
export function rarityFrame(scene, rar, s) {
  const key = `rf_${rar}_${s}`;
  if (scene.textures.exists(key)) return key;
  const cv = document.createElement("canvas");
  cv.width = cv.height = s + 6;
  const g = cv.getContext("2d"), o = 3;
  const px = (x, y, c, w = 1, h = 1) => ((g.fillStyle = c), g.fillRect(o + x, o + y, w, h));
  const box = (c, t, cut = 0) => {
    for (let i = 0; i < t; i++) {
      px(cut, i, c, s - cut * 2, 1), px(cut, s - 1 - i, c, s - cut * 2, 1), px(i, cut, c, 1, s - cut * 2), px(s - 1 - i, cut, c, 1, s - cut * 2);
    }
  };
  if (rar === "common") (box("#2a2a2a", 2), box("#8a8a8a", 1));
  else if (rar === "uncommon") {
    box("#1a3a14", 2), box("#4aa83a", 1);
    const L = Math.max(4, s >> 2);
    for (const [x, y, dx, dy] of [[0, 0, 1, 1], [s - 1, 0, -1, 1], [0, s - 1, 1, -1], [s - 1, s - 1, -1, -1]])
      for (let k = 0; k < L; k++) (px(x + dx * k - (dx < 0 ? 0 : 0), y - dy * 1, "#a8ff90"), px(x - dx * 1, y + dy * k, "#a8ff90"), px(x + dx * k, y, "#7be36a"), px(x, y + dy * k, "#7be36a"));
  } else if (rar === "rare") {
    box("#0e2240", 2), box("#4a90e0", 1);
    px(1, 1, "#4a90e0", s - 2, 1);
    for (const [x, y] of [[1, 1], [s - 4, 1], [1, s - 4], [s - 4, s - 4]]) (px(x, y, "#2a5a98", 3, 3), px(x, y, "#cfe6ff"), px(x + 1, y + 1, "#8ac0ff"));
  } else if (rar === "epic") {
    const c = 3;
    box("#2a1040", 2, c), box("#a060e0", 1, c);
    for (let k = 0; k <= c; k++) for (const [x, y] of [[c - k, k], [s - 1 - c + k, k], [k, s - 1 - c + k], [s - 1 - k, s - 1 - c + k]]) px(x, y, "#c58aff");
    const m = s >> 1;
    px(m - 2, -2, "#5a2a8a", 4, 4), px(m - 1, -2, "#f0c8ff", 2, 1), px(m - 1, -1, "#d090ff", 2, 2);
  } else {
    box("#3a2408", 3), box("#f0b030", 2), box("#ffe9a0", 1);
    for (const [x, y, dx, dy] of [[0, 0, 1, 1], [s - 1, 0, -1, 1], [0, s - 1, 1, -1], [s - 1, s - 1, -1, -1]]) {
      px(x + dx * 2, y + dy * 2, "#fff4c0"), px(x + dx * 3, y + dy * 2, "#f0b030"), px(x + dx * 2, y + dy * 3, "#f0b030"), px(x + dx * 3, y + dy * 3, "#b07010");
      px(x - dx * 1, y - dy * 1, "#ffd860");
    }
    const m = s >> 1;
    px(m - 3, -3, "#3a2408", 6, 4), px(m - 2, -3, "#f0b030", 4, 3), px(m - 1, -3, "#fff4c0", 2, 1);
  }
  scene.textures.addCanvas(key, cv);
  return key;
}

const RAR_KINDS = new Set(["skill", "magic"]);
const RARITY_FRAMES = !1;

// 스킬·마법 그림 위에 희귀도 테두리를 얹는다 (전설은 은은한 빛이 돈다). 돌려준 물체 목록은 부르는 쪽이 지운다
//   2026-12-10: 등급은 칸 뒷배경 티어 색으로만 보인다 (알비온식) → 희귀도 테두리는 쓰지 않는다
export function rarityDeco(scene, it, x, y, s, depth) {
  if (!it || !RAR_KINDS.has(it.kind ?? IT.BASE[it.id]?.kind) || !RARITY_FRAMES) return [];
  const rar = IT.RARITY_OF(it), out = [scene.add.image(x, y, rarityFrame(scene, rar, s)).setDepth(depth)];
  if (rar === "legendary" || rar === "epic") {
    const gl = scene.add.image(x, y, "vx_glow").setTint(IT.RARITY_COL[rar]).setBlendMode(R.Phaser.BlendModes.ADD).setScale((s / 40) * 1.2).setAlpha(rar === "legendary" ? 0.5 : 0.28).setDepth(depth - 0.1);
    const tw = scene.tweens.add({ targets: gl, alpha: rar === "legendary" ? 0.2 : 0.12, scale: (s / 40) * 1.45, duration: 900, yoyo: !0, repeat: -1 });
    gl.once("destroy", () => tw.remove());
    out.push(gl);
  }
  return out;
}

// 부팅 시 생성하는 공용 텍스처
// 타이틀에 필요 없는 그림: 아이템 아이콘 (boot.js bootRest가 부른다)
export function bootIconsLate(scene) {
  ICON.bootIcons(scene, R.PixelCanvas, R.addTex);
}
export function bootTextures(scene) {
  GATES.gateTextures(scene);
  CHS.chestTextures(scene);
  VFX.bootVfx(scene, R.PixelCanvas, R.addTex);
  // 아이템 아이콘은 타이틀 뒤로 미룬다 (bootIconsLate — 시작 로딩 줄이기 12/11)
  HERO.POSES.length || HERO.setPoses(R.HERO_POSES);
  HERO.computeHands();
  HERO.bakeUi(scene, R);
  ATMO.bootAtmo(scene);
  const g = (k, w, h, f) => {
    const b = new R.PixelCanvas(w, h);
    f(b);
    R.addTex(scene, k, b);
  };
  // 각인 아이콘
  g("fr_rune", 20, 20, (b) => {
    b.circle(10, 10, 8, 0x3a2e48);
    b.ring(10, 10, 8, 1.5, 0xd8c090);
    b.line(10, 4, 10, 16, 0xffe8b0);
    b.line(6, 7, 14, 13, 0xffe8b0);
    b.line(14, 7, 6, 13, 0xffe8b0);
    b.outline();
  });
  // 융합석
  g("fr_stone", 16, 16, (b) => {
    b.poly([[8, 1], [14, 6], [12, 14], [4, 14], [2, 6]], 0x3c86b4);
    b.poly([[8, 3], [12, 7], [10, 12], [6, 12], [4, 7]], 0x7cc8ee);
    b.px(7, 5, 0xffffff);
    b.px(8, 5, 0xffffff);
    b.outline();
  });
  // 카드용 흰 문양 14x14 (색은 tint)
  const W = 0xffffff;
  g("perk_frw", 14, 14, (b) => { b.line(2, 12, 11, 3, W); b.line(3, 12, 12, 3, W); b.line(2, 9, 5, 12, W); b.rect(10, 2, 3, 2, W); });
  g("perk_frs", 14, 14, (b) => { b.ring(7, 7, 6, 1.5, W); b.line(3, 7, 11, 7, W); b.line(9, 4, 12, 7, W); b.line(9, 10, 12, 7, W); });
  g("perk_frm", 14, 14, (b) => { b.circle(7, 7, 4, W); b.ring(7, 7, 6.5, 1, W, 160); b.px(2, 2, W); b.px(12, 3, W); b.px(11, 12, W); });
  g("perk_fra", 14, 14, (b) => { b.poly([[2, 2], [12, 2], [12, 8], [7, 13], [2, 8]], W); b.rect(6, 4, 2, 6, 0x000000, 90); });
  g("perk_frg", 14, 14, (b) => { b.ring(7, 7, 6, 1.5, W); b.line(7, 2, 7, 12, W); b.line(3, 4, 11, 10, W); b.line(11, 4, 3, 10, W); });
  g("perk_frstone", 14, 14, (b) => { b.poly([[7, 1], [13, 5], [11, 13], [3, 13], [1, 5]], W); });
  // 지역 재료 아이콘
  const shade = (c, k) => ((Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k)) >>> 0;
  for (const m of IT.MAT_LIST)
    g(`fr_mat_${m.id}`, 12, 12, (b) => {
      if (m.id === "ember") (b.circle(6, 7, 4.5, 0x2a1a14), b.circle(5, 6, 2.5, m.color), b.px(7, 8, 0xffe0a0));
      else if (m.id === "ore") (b.poly([[1, 9], [3, 3], [8, 1], [11, 6], [9, 11], [3, 11]], 0x5a5a66), b.poly([[4, 5], [7, 3], [9, 6], [6, 8]], m.color), b.px(5, 9, 0xe0e8f0));
      else (b.poly([[6, 0], [10, 5], [6, 11], [2, 5]], shade(m.color, 0.6)), b.poly([[6, 1], [8, 5], [6, 9], [4, 5]], m.color), b.px(5, 3, 0xffffff));
      b.outline();
    });
  // 구역 관문: 돌 아치 + 안쪽 빛
  g("fr_gate", 30, 46, (b) => {
    const S0 = 0x5a5468, S1 = 0x7a748a, S2 = 0x3a3446;
    b.rect(1, 42, 28, 4, S2);
    b.rect(2, 10, 6, 33, S0);
    b.rect(22, 10, 6, 33, S0);
    b.rect(3, 10, 3, 32, S1);
    b.rect(23, 10, 3, 32, S1);
    b.poly([[2, 12], [6, 5], [15, 1], [24, 5], [28, 12], [22, 12], [20, 8], [15, 6], [10, 8], [8, 12]], S0);
    b.poly([[4, 10], [8, 5], [15, 3], [15, 5], [10, 7], [7, 11]], S1);
    b.rect(13, 1, 4, 5, 0xd8c090);
    for (const y of [18, 26, 34]) (b.rect(2, y, 6, 1, S2), b.rect(22, y, 6, 1, S2));
    b.outline();
  });
  g("fr_gate_glow", 16, 30, (b) => {
    for (let y = 0; y < 30; y++)
      for (let x = 0; x < 16; x++) {
        const dx = (x - 7.5) / 8, dy = (y - 15) / 15;
        const d = dx * dx + dy * dy;
        d < 1 && b.px(x, y, 0xffffff, Math.round(230 * (1 - d)));
      }
  });
  // 위로 가는 문: 하늘빛 아치 + 위로 오르는 계단
  g("fr_gate_up", 30, 46, (b) => {
    const S0 = 0x8a9ab8, S1 = 0xc8d8f0, S2 = 0x4a5878;
    b.rect(1, 42, 28, 4, S2);
    b.rect(2, 12, 5, 31, S0);
    b.rect(23, 12, 5, 31, S0);
    b.rect(3, 12, 2, 30, S1);
    b.rect(24, 12, 2, 30, S1);
    b.poly([[2, 14], [15, 0], [28, 14], [23, 14], [15, 6], [7, 14]], S0);
    b.poly([[4, 13], [15, 2], [15, 5], [7, 13]], S1);
    for (let k = 0; k < 4; k++) b.rect(9 + k * 2, 38 - k * 6, 12 - k * 4, 3, 0xe8f4ff);
    b.poly([[15, 9], [19, 14], [11, 14]], 0xffffff);
    b.outline();
  });
  // 아래로 가는 문: 바위 동굴 입구
  g("fr_gate_down", 34, 40, (b) => {
    const S0 = 0x5a4a3a, S1 = 0x7a6a52, S2 = 0x2a2018;
    b.poly([[0, 40], [2, 22], [8, 8], [17, 2], [26, 8], [32, 22], [34, 40]], S0);
    b.poly([[3, 38], [5, 22], [10, 10], [17, 5], [17, 9], [12, 14], [8, 24], [7, 38]], S1);
    b.poly([[7, 40], [9, 24], [13, 15], [17, 12], [21, 15], [25, 24], [27, 40]], 0x0a0806);
    b.poly([[17, 26], [21, 31], [13, 31]], 0xffd890);
    b.poly([[17, 36], [21, 31], [13, 31]], 0xffd890);
    b.rect(0, 38, 34, 2, S2);
    b.outline();
  });
  // 귀환 표석
  g("fr_waystone", 18, 36, (b) => {
    b.rect(2, 30, 14, 6, 0x3a3440);
    b.rect(1, 33, 16, 3, 0x2a2430);
    b.poly([[4, 30], [3, 6], [9, 1], [15, 6], [14, 30]], 0x6a6478);
    b.poly([[5, 29], [5, 7], [9, 3], [9, 29]], 0x847e92);
    b.line(9, 9, 9, 24, 0x80f0ff);
    b.line(6, 13, 12, 13, 0x80f0ff);
    b.line(7, 19, 11, 19, 0x80f0ff);
    b.ring(9, 16, 3, 1, 0xc0ffff);
    b.outline();
  });
  // 드롭 빛기둥
  g("fr_beam", 8, 48, (b) => {
    for (let y = 0; y < 48; y++) b.rect(0, y, 8, 1, 0xffffff, Math.round(200 * (1 - y / 48)));
  });
}
