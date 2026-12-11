// 거점(갈림길 요새) 짓기: 넓이·도착 자리 · 건물·나무·물가 배치(buildHub) · 거점 시차 배경(hubParallax)
import { setDither } from "./bgart.js";
import { PAL, skyGold, hillsVillage, pineBand, leafTree, birch, groundBank, waterBank, waterPlants, groundProps, boulderArt, canvasOf as canvasP } from "./hubpaint.js";
import * as ZN from "./zones.js";
import { guildHouse, GH_PT } from "./guildpaint.js";
import { signArt } from "./hubsigns.js";
import { guildAlive } from "./guildhall.js";
import { stairsUp, deepGate, balloonDock, skyStair, caveBack, caveFar, caveMid, caveCeil, rockBank, caveWater, caveFront, cloudSea, farIsles, isleBank, cloudFront } from "./hubpaint3.js";
import { CLOTH, skyLift, runeStone, signpost2, mineHead, cart2, tent2, lamp2, fusionForge } from "./hubpaint2.js";
import { storeHall, marketHall, dojoHall, sawMill, weaveHouse, apothHouse, kitchenHall, tanHouse, masonHall, smeltHall, smithHall, armorHall, mageTower, gateHouse, recordBoard } from "./hubpaint4.js";

// 세 층 (2026-12-11): 하늘 정원 · 마을 광장(가운데) · 지하 공방 — 층마다 따로 짓고 승강기 · 계단으로 오간다
export const FLOOR_W = { ground: 2290, sky: 1960, under: 1930 };
export const HUB_W = FLOOR_W.ground;
// 돌아온 방향별로 설 자리 (문 바로 안쪽) · 층
export const ARRIVE = { L: ["ground", 200], R: ["ground", 2090], U: ["sky", 1760], D: ["under", 230] };
export const ARRIVE_X = { L: 200, R: 2090 };


// ── 시설 배치 (왼쪽에서 오른쪽) ──
const dirName = (dx, dy) => { const z = ZN.cell(dx, dy); return z && z !== ZN.HUB_ID ? ZN.BY_ID[z.id ?? z]?.name ?? "" : ""; };

export function FACS(floor = "ground") {
  if (floor === "sky")
    // 하늘 정원: 도장 · 나무와 실 · 약초 · 부엌 · 마법사 탑 · 위로 가는 하늘 사다리
    return [
      { id: "dojo", name: "무술 도장", x: 220, art: dojoHall, npc: ["npc_trainer", 44, !0], dummy: -140, sign: [-118, 1] },
      { id: "lumber", name: "제재소", x: 490, art: sawMill, npc: ["npc_quarter", -44, !1], sign: [-90, 1] },
      { id: "loom", name: "베틀", x: 740, art: weaveHouse, npc: ["npc_clerk", -40, !1], sign: [-74, -1] },
      { id: "toGround", name: "▼ 마을 광장", x: 975, art: balloonDock, floorTo: "ground" },
      { id: "apoth", name: "약방", x: 1200, art: apothHouse, npc: ["npc_apprais", -42, !1], sign: [86, 1] },
      { id: "kitchen", name: "부엌 화덕", x: 1420, art: kitchenHall, npc: ["npc_barkeep", 30, !0], sign: [-112, 1] },
      { id: "lab", name: "마법사 탑", x: 1650, art: mageTower, npc: ["npc_mage", 46, !0] },
      { id: "exitU", name: `▲ ${dirName(0, -1)}`, x: 1860, art: skyStair, exit: "U" },
    ];
  if (floor === "under")
    // 지하 공방: 불과 쇠와 돌 — 갱도 · 무두질 · 석공 · 제련 · 대장간 · 갑옷 · 융합로
    return [
      { id: "exitD", name: `▼ ${dirName(0, 1)}`, x: 110, art: deepGate, exit: "D" },
      { id: "tan", name: "무두질터", x: 360, art: tanHouse, npc: ["npc_barkeep", 42, !0], sign: [-36, -1] },
      { id: "mason", name: "석공장", x: 600, art: masonHall, npc: ["npc_trainer", 14, !0], sign: [-80, -1] },
      { id: "smelt", name: "제련소", x: 840, art: smeltHall, npc: ["npc_smith", -46, !1], sign: [104, -1] },
      { id: "toGround", name: "▲ 마을 광장", x: 1085, art: stairsUp, floorTo: "ground" },
      { id: "forge", name: "대장간", x: 1330, art: smithHall, npc: ["npc_smith", -70, !1], sign: [-114, 1] },
      { id: "armory", name: "갑옷 공방", x: 1570, art: armorHall, npc: ["npc_armorer", 56, !0], sign: [-102, 1] },
      // 융합로 (2026-11-29): 융합은 거점 융합로에서만
      { id: "fuse", name: "융합로", x: 1810, art: fusionForge },
    ];
  // 마을 광장: 들고 나는 곳 — 창고 · 판매소 · 길드 · 운명의 비석(도착) · 게시판 · 하늘 승강기 · 지하 갱도
  return [
    { id: "exitL", name: `◀ ${dirName(-1, 0)}`, x: 100, art: () => gateHouse(0x3a7a44), exit: "L" },
    { id: "wardrobe", name: "창고", x: 335, art: storeHall, npc: ["npc_quarter", 30, !0], sign: [-112, 1] },
    { id: "market", name: "판매소", x: 575, art: marketHall, npc: ["npc_trader", -72, !0] },
    // 모험가 길드 (2026-11-30): 문으로 들어가면 홀 실내
    { id: "guild", name: "모험가 길드", x: GUILD_X, art: guildHouse },
    { id: "destiny", name: "운명의 비석", x: 1150, art: runeStone },
    { id: "plaza", x: 1275, art: signpost2 },
    { id: "board", name: "기록 게시판", x: 1450, art: recordBoard, npc: ["npc_scribe", -70, !1] },
    { id: "toSky", name: "▲ 하늘 정원", x: 1700, art: skyLift, floorTo: "sky" },
    { id: "toUnder", name: "▼ 지하 공방", x: 1945, art: mineHead, floorTo: "under" },
    { id: "exitR", name: `▶ ${dirName(1, 0)}`, x: 2190, art: () => gateHouse(0xb87a30), exit: "R" },
  ];
}
export const GUILD_X = 870;
// 시설이 있는 층 · 층마다 다른 층으로 가는 문
let FO = null;
export const floorOf = (id) => (FO ??= Object.fromEntries(["sky", "under", "ground"].flatMap((f) => FACS(f).filter((q) => !q.floorTo).map((q) => [q.id, f]))))[id];
// 지금 층에서 id 시설로 가는 길: 같은 층이면 그 시설, 아니면 그 층으로 가는 문 (목표 줄 화살표가 쓴다)
export function facPath(facs, cur, id) {
  const f = facs?.find((q) => q.id === id);
  if (f || !cur) return f;
  const to = floorOf(id);
  if (!to || to === cur) return f;
  return facs.find((q) => q.floorTo === (cur === "ground" ? to : "ground"));
}

// 발밑 접지 그림자 (사람이 땅에 서 있게 보이도록: 넓고 옅은 타원 + 좁고 짙은 심)
function footShadow(sc, x, y, depth) {
  const g = sc.add.graphics().setDepth(depth);
  g.fillStyle(0x140c06, 0.22).fillEllipse(0, 0, 22, 5);
  g.fillStyle(0x140c06, 0.28).fillEllipse(0, 0, 12, 3);
  return g.setPosition(x, y);
}
// 지하: 화면 가장자리 어둡게
function vignette(W, H) {
  const c = document.createElement("canvas");
  (c.width = W), (c.height = H);
  const x = c.getContext("2d"), gr = x.createRadialGradient(W / 2, H * 0.6, H * 0.3, W / 2, H * 0.6, W * 0.6);
  gr.addColorStop(0, "rgba(6,4,3,0)"), gr.addColorStop(1, "rgba(6,4,3,0.55)");
  (x.fillStyle = gr), x.fillRect(0, 0, W, H);
  return c;
}
// 그림은 한 번만 그린다 (길드 홀을 드나들 때 거점을 다시 짜므로)
const MEMO = new Map();
const mm = (k, fn) => (MEMO.has(k) || MEMO.set(k, fn()), MEMO.get(k));
export function buildHub(sc, R, gy, floor = "ground") {
  // 레퍼런스 ref08 기준: 역광 하늘 · 구릉 마을 · 침엽수 띠 · 잎 뭉치 나무 · 이엉지붕 긴 집 · 흙 단면 · 비치는 물 · 물풀 전경
  setDither(!1);
  const { GAME_W: W, GAME_H: Hh, Phaser } = R;
  const ADD = Phaser.BlendModes.ADD;
  const tex = (key, canvas) => (sc.textures.exists(key) || sc.textures.addCanvas(key, canvas), key);
  const layers = [];
  const lay = (key, cv, f, y, d) => { const t = sc.add.tileSprite(W / 2, y, W, cv.height, tex(key, cv)).setOrigin(0.5, 1).setScrollFactor(0).setDepth(d); t.setData("f", f); layers.push(t); return t; };
  const SUN = floor === "sky" ? [470, 96] : [130, 118];
  if (floor === "ground") {
    sc.add.image(W / 2, Hh / 2, tex("h7_sky", mm("sky", () => skyGold(W, Hh, SUN)))).setScrollFactor(0).setDepth(-100);
    lay("h7_hills", mm("hills", () => hillsVillage(640, 200)).c, 0.06, gy + 6, -98).setTint(0x8088c8);
    const haze = sc.add.graphics().setScrollFactor(0).setDepth(-97.5);
    for (let i = 0; i < 20; i++) haze.fillStyle(0x7078c0, 0.02 * (20 - Math.abs(i - 10) * 2)).fillRect(0, gy - 100 + i * 3, W, 3);
    lay("h7_pinesF", mm("pF", () => pineBand(640, 150, 7, 0.34)), 0.14, gy - 4, -97).setTint(0xa0a8dc);
    const haze2 = sc.add.graphics().setScrollFactor(0).setDepth(-96.5);
    for (let i = 0; i < 16; i++) haze2.fillStyle(0x6a74bc, 0.016 * (16 - Math.abs(i - 8) * 2)).fillRect(0, gy - 60 + i * 3, W, 3);
    lay("h7_pinesN", mm("pN", () => pineBand(640, 190, 5, 0.04, 26)), 0.26, gy + 4, -96);
    // 해에서 퍼지는 빛줄기 (숲 위, 건물 뒤)
    const rays = sc.add.graphics().setScrollFactor(0).setDepth(-95).setBlendMode(ADD);
    for (let k = 0; k < 7; k++) { const a = 0.12 + k * 0.17 + Math.sin(k * 3.1) * 0.05, a2 = a + 0.05 + (k % 3) * 0.02, RL = 760; rays.fillStyle(0xa8b8ff, 0.02).fillTriangle(SUN[0], SUN[1], SUN[0] + Math.cos(a) * RL, SUN[1] + Math.sin(a) * RL, SUN[0] + Math.cos(a2) * RL, SUN[1] + Math.sin(a2) * RL); }
    for (let i = 0; i < 5; i++) {
      const b = sc.add.text(-20, 50 + i * 10, "v", { fontSize: "8px", color: "#3a3428" }).setScrollFactor(0.1).setDepth(-97);
      sc.tweens.add({ targets: b, x: W + 200, y: b.y - 14, duration: 30000 + i * 2500, delay: i * 2300, repeat: -1 });
    }
  } else if (floor === "sky") {
    // 하늘 정원: 달빛 하늘 · 먼 떠 있는 섬 · 발아래 구름 바다 · 흘러가는 구름 자락
    sc.add.image(W / 2, Hh / 2, tex("h9s_sky", mm("s_sky", () => skyGold(W, Hh, SUN)))).setScrollFactor(0).setDepth(-100);
    lay("h9s_far", mm("s_far", () => farIsles(640, 170)), 0.05, gy - 34, -98).setTint(0x9aa0d0);
    lay("h9s_sea", mm("s_sea", () => cloudSea(640, 130)), 0.1, Hh, -97).setTint(0xb8c0e8);
    for (let k = 0; k < 4; k++) {
      const c = sc.add.image(-60 - k * 170, 70 + k * 34, "vx_soft").setTint(0xf0f0ff).setAlpha(0.16).setScale(5 + k, 1.4).setScrollFactor(0.15).setDepth(-96);
      sc.tweens.add({ targets: c, x: W + 260, duration: 70000 + k * 9000, delay: k * 4000, repeat: -1 });
    }
  } else {
    // 지하 공방: 어두운 굴 · 먼 바위 기둥과 굴 마을 불빛 · 버팀 나무틀 · 늘어진 종유석 천장
    sc.add.image(W / 2, Hh / 2, tex("h9u_back", mm("u_back", () => caveBack(W, Hh)))).setScrollFactor(0).setDepth(-100);
    lay("h9u_far", mm("u_far", () => caveFar(640, 200)), 0.07, gy + 6, -98);
    lay("h9u_mid", mm("u_mid", () => caveMid(640, 230)), 0.24, gy + 4, -96);
    const ce = mm("u_ceil", () => caveCeil(640, 120)), ct = sc.add.tileSprite(W / 2, 0, W, ce.height, tex("h9u_ceil", ce)).setOrigin(0.5, 0).setScrollFactor(0).setDepth(-95);
    ct.setData("f", 0.4), layers.push(ct);
  }
  const glow = (x, y, s, col = 0xffb050, a = 0.5) => {
    const g = sc.add.image(x, y, "vx_glow").setBlendMode(ADD).setTint(col).setAlpha(a).setScale(s / 24).setDepth(7);
    sc.tweens.add({ targets: g, alpha: a * 0.6, duration: 900 + Math.random() * 900, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  };
  const WL = gy + 30, refl = [];
  const shadows = sc.add.graphics().setDepth(2.3);
  const place = (key, p, x, depth = 1, rf = 0.28) => {
    sc.add.image(x, gy + 1, tex(key, p.c)).setOrigin(0.5, 1).setDepth(depth);
    rf && floor !== "sky" && refl.push(sc.add.image(x, WL + 22, key).setOrigin(0.5, 0).setFlipY(!0).setAlpha(rf * (floor === "under" ? 0.7 : 1)).setTint(floor === "under" ? 0x4a5a6a : 0x7a8a84).setDepth(2.05));
    const w = p.w * 0.75, x0 = x - w / 2;
    for (let i = 0; i < 4; i++) shadows.fillStyle(0x1a1208, 0.09).fillRect(x0 + i * 3, gy - 1, w - i * 6, 2 + i * 0.5);
    const ox = x - p.w / 2, oy = gy + 1 - p.h;
    for (const [lx, ly, s, col] of p.lights ?? []) glow(ox + lx, oy + ly, s * 1.7, col ?? 0xffb050, 0.55);
    return { ox, oy, w: p.w, h: p.h };
  };
  const out = { facilities: [], layers, street: null, floor: [], ext: [], VY: gy - 170 };
  if (floor === "ground") {
    // 큰 나무 (가을 노랑 · 올리브 · 자작) — 한 화면에 한두 그루, 사이로 구릉이 보이게
    for (const [k, fn, x] of [["h7_t1", () => leafTree(PAL.autumn, 1, 1), 205], ["h7_t2", () => leafTree(PAL.olive, 4, 1.05), 715], ["h7_t3", () => birch(PAL.olive, 7, 1), 1040], ["h7_t4", () => leafTree(PAL.autumn, 9, 0.95), 1565], ["h7_t5", () => leafTree(PAL.olive, 12, 1.1), 2065], ["h7_t6", () => birch(PAL.autumn, 15, 0.95), 1340]]) place(k, mm(k, fn), x, 0.7, 0.22);
    // 큰 바위 무더기 (건물 뒤)
    for (const [k, w, h, x, sd] of [["h7_rock1", 70, 44, 150, 1], ["h7_rock2", 56, 34, 1225, 2], ["h7_rock4", 46, 28, 2040, 4]]) place(k, mm(k, () => boulderArt(w, h, sd)), x, 0.65, 0.2);
    place("h8_cart", mm("h8_cart", cart2), 1560, 1.4, 0.2);
  } else if (floor === "sky") {
    // 섬 위 나무 (집 사이 뒤) · 천막 · 바위
    for (const [k, fn, x] of [["h9s_t1", () => leafTree(PAL.autumn, 21, 0.9), 360], ["h9s_t2", () => birch(PAL.olive, 22, 1), 615], ["h9s_t3", () => leafTree(PAL.olive, 23, 1), 1095], ["h9s_t4", () => leafTree(PAL.autumn, 24, 0.85), 1530], ["h9s_t5", () => birch(PAL.autumn, 25, 0.9), 1950]]) place(k, mm(k, fn), x, 0.7, 0);
    for (const [k, w, h, x, sd] of [["h9s_rock1", 58, 36, 40, 5], ["h9s_rock2", 44, 26, 1305, 6]]) place(k, mm(k, () => boulderArt(w, h, sd)), x, 0.65, 0);
    place("h9s_tent", mm("h9s_tent", () => tent2(72, 62, CLOTH.blue)), 1095, 0.8, 0);
  } else {
    // 굴 바닥 바위 · 광석 수레
    for (const [k, w, h, x, sd] of [["h9u_rock1", 64, 40, 228, 7], ["h9u_rock2", 50, 30, 965, 8], ["h9u_rock3", 70, 44, 1690, 9]]) place(k, mm(k, () => boulderArt(w, h, sd)), x, 0.65, 0.15);
    place("h9u_cart", mm("h9u_cart", cart2), 1192, 1.4, 0.15);
  }
  for (const f of FACS(floor)) {
    const fk = f.floorTo ? f.id + "_" + floor : f.id, p = mm(fk, f.art);
    const { ox, oy } = place("h8_" + fk, p, f.x, f.exit ? 1.2 : 1);
    f.prop && place("h8p_" + f.id, mm("p_" + f.id, f.prop[0]), f.x + f.prop[1], 1.4, 0.2);
    p.chim && sc.add.particles(ox + p.chim[0], oy + p.chim[1], "hub_smoke", { speedY: { min: -24, max: -10 }, speedX: { min: 3, max: 10 }, lifespan: 3200, frequency: f.id === "forge" || f.id === "smelt" ? 220 : 340, alpha: { start: 0.42, end: 0 }, scale: { start: 0.5, end: 1.8 } }).setDepth(0);
    const STEAM = { kitchen: [-80, 30, 0xffffff], apoth: [-102, 24, 0xc8f0b0] }[f.id];
    STEAM && sc.add.particles(f.x + STEAM[0], gy - STEAM[1], "hub_smoke", { x: { min: -4, max: 4 }, speedY: { min: -18, max: -8 }, lifespan: 1800, frequency: 420, alpha: { start: 0.3, end: 0 }, scale: { start: 0.25, end: 0.9 }, tint: STEAM[2] }).setDepth(7.6);
    if (f.id === "forge") sc.add.particles(f.x - 78, gy - 22, "vx_px", { x: { min: -10, max: 10 }, speedY: { min: -70, max: -30 }, lifespan: 1100, frequency: 70, tint: [0xffd060, 0xff7020], blendMode: ADD }).setDepth(8);
    if (f.id === "smelt") sc.add.particles(f.x + 64, gy - 14, "vx_px", { x: { min: -6, max: 6 }, speedY: { min: -50, max: -20 }, lifespan: 1000, frequency: 110, tint: [0xffd060, 0xff7020], blendMode: ADD }).setDepth(8);
    if (f.id === "guild") guildAlive(sc, ADD, ox, oy, GH_PT);
    if (f.id === "fuse") {
      sc.add.particles(ox + 104, oy + 0, "hub_smoke", { speedY: { min: -24, max: -10 }, speedX: { min: 2, max: 10 }, lifespan: 3400, frequency: 280, alpha: { start: 0.45, end: 0 }, scale: { start: 0.5, end: 1.8 } }).setDepth(0);
      sc.add.particles(f.x, gy - 18, "vx_px", { x: { min: -12, max: 12 }, speedY: { min: -60, max: -24 }, lifespan: 1000, frequency: 80, tint: [0xffd060, 0xff7020], blendMode: ADD }).setDepth(8);
      sc.add.particles(f.x, oy + 79, "vx_px", { x: { min: -10, max: 10 }, y: { min: -8, max: 8 }, speedY: { min: -22, max: -8 }, lifespan: 1600, frequency: 150, tint: [0x8ad0f0, 0xe0f6ff], blendMode: ADD }).setDepth(8);
    }
    if (f.id === "destiny") sc.add.particles(f.x, oy + 110, "vx_px", { x: { min: -22, max: 22 }, y: { min: -60, max: 40 }, speedY: { min: -30, max: -12 }, lifespan: 1800, frequency: 120, tint: [0xffd060, 0xfff0b0], blendMode: ADD }).setDepth(8);
    if (f.exit === "D" || f.id === "toUnder") sc.add.particles(f.x, gy - 8, "vx_px", { x: { min: -18, max: 18 }, speedY: { min: -40, max: -16 }, lifespan: 1400, frequency: 90, tint: [0xff8040, 0xffc060], blendMode: ADD }).setDepth(8);
    if (f.exit === "U" || f.id === "toSky") sc.add.particles(f.x + 20, gy - 60, "vx_soft", { x: { min: -14, max: 14 }, speedY: { min: -60, max: -30 }, lifespan: 2200, frequency: 140, scale: { start: 0.25, end: 0 }, tint: [0xfff0d0, 0xffffff], blendMode: ADD }).setDepth(8);
    if (f.npc) {
      const [k, dx, flip] = f.npc;
      sc.textures.exists(k) && !sc.anims.exists(k + "_idle") && sc.anims.create({ key: k + "_idle", frames: sc.anims.generateFrameNumbers(k, { start: 0, end: Math.min(3, sc.textures.get(k).frameTotal - 2) }), frameRate: 4, repeat: -1 });
      sc.textures.exists(k) && (footShadow(sc, f.x + dx, gy + 1, 7.4), sc.add.sprite(f.x + dx, gy + 1, k, 0).setOrigin(0.5, 1).setDepth(7.5).setFlipX(flip).play(k + "_idle"));
    }
    // 건물 이름표는 없다 (2026-12-10) — 같은 모양 집에는 글자 없는 걸린 간판
    let signGlow = null;
    if (f.sign != null) {
      // 기둥 + 팔 + 매단 판자 (판매소 둥근 간판과 같은 방식). sign = [기둥 x(건물 중심 기준), 팔 방향]
      const [px, dir] = f.sign, s = mm("sign_" + f.id, () => signArt(f.id, dir)), k = tex("h10_sign_" + f.id, s.c), sx = f.x + px + s.ax;
      sc.add.image(sx, gy + 1, k).setOrigin(0, 1).setDepth(1.45);
      signGlow = sc.add.image(sx, gy + 1, tex("h10_signg_" + f.id, s.g)).setOrigin(0, 1).setDepth(1.46).setBlendMode(ADD).setAlpha(0);
    }
    f.name && out.facilities.push({ id: f.id, name: f.name, x: f.x, labelY: oy, dummyX: f.dummy ? f.x + f.dummy : null, exit: f.exit, floorTo: f.floorTo, signGlow });
  }
  const lampXs = { ground: [460, 730, 1010, 1210, 1590, 1830, 2075], sky: [350, 865, 1090, 1310, 1760], under: [235, 480, 720, 965, 1205, 1450, 1690] }[floor];
  for (const x of lampXs) place("h8_lantern", mm("lamp2", lamp2), x, 3, floor === "sky" ? 0 : 0.25);
  // 땅선 소품 (덤불 · 들꽃 · 풀포기 · 돌 · 버섯 · 울타리) — 출구 앞은 비운다
  const FW = FLOOR_W[floor], SKIP = { ground: [[30, 170], [1100, 1200], [1880, 2010], [2110, 2280]], sky: [[900, 1050], [1800, 1960]], under: [[40, 180], [1000, 1170]] }[floor];
  floor !== "under" && sc.add.image(0, gy + 1, tex("h7_props_" + floor, mm("props_" + floor, () => groundProps(FW, 40, SKIP)))).setOrigin(0, 1).setDepth(2.4);
  // 전경: 흙 단면(땅선 = 캔버스 8번 줄) → 비치는 물 → 물풀 (물풀은 더 빠르게 흐른다)
  const fl = (key, cv, f, y, d) => { const t = sc.add.tileSprite(W / 2, y, W, cv.height, tex(key, cv)).setOrigin(0.5, 0).setScrollFactor(0).setDepth(d); t.setData("f", f), out.floor.push(t); return t; };
  if (floor === "ground") {
    fl("h7_water", mm("water", () => waterBank(640, Hh - WL + 2)), 1, WL, 2.0);
    fl("h7_bank", mm("bank", () => groundBank(640, 46)), 1, gy - 8, 2.2);
    fl("h7_plants", mm("plants", () => waterPlants(640, 110)), 1.22, Hh - 110, 3);
    // 물 위 오리 두 마리 (생기)
    const duck = canvasP(12, 8, (B) => { for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) B.put(1 + i, 4 + j - (i > 6 ? 1 : 0), j === 0 ? 0xa08060 : 0x6a5038); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) B.put(8 + i, 1 + j, j === 0 ? 0x3a7a4a : 0x2a5a3a); B.put(11, 2, 0xe8a030); });
    for (let k = 0; k < 2; k++) {
      const d = sc.add.image(500 + k * 900, WL + 24 + k * 10, tex("h7_duck", duck)).setDepth(2.25);
      sc.tweens.add({ targets: d, x: d.x + 260, duration: 26000 + k * 6000, yoyo: !0, repeat: -1, ease: "Sine.easeInOut", onYoyo: () => d.setFlipX(!0), onRepeat: () => d.setFlipX(!1) });
      sc.tweens.add({ targets: d, y: d.y + 1, duration: 900, yoyo: !0, repeat: -1 });
    }
    // 해 번짐 (화면 위에 부드럽게) + 따뜻한 먼지
    sc.add.image(SUN[0], SUN[1], "vx_glow").setBlendMode(ADD).setTint(0x90a8ff).setScale(16).setAlpha(0.14).setScrollFactor(0).setDepth(-94.5);
    sc.add.image(SUN[0], SUN[1], "vx_glow").setBlendMode(ADD).setTint(0xa0b0ff).setScale(30).setAlpha(0.04).setScrollFactor(0).setDepth(50);
    sc.add.image(SUN[0] - 10, SUN[1] + 10, "vx_glow").setBlendMode(ADD).setTint(0xc8d4ff).setScale(5).setAlpha(0.1).setScrollFactor(0).setDepth(-94.5);
  } else if (floor === "sky") {
    // 섬 바위 단면(아래는 비어 구름 바다가 보임) → 앞 구름 자락
    fl("h9s_bank", mm("s_bank", () => isleBank(640, 150)), 1, gy - 8, 2.2);
    fl("h9s_front", mm("s_front", () => cloudFront(640, 90)), 1.3, Hh - 70, 3).setAlpha(0.92);
    sc.add.image(SUN[0], SUN[1], "vx_glow").setBlendMode(ADD).setTint(0xa0b0ff).setScale(14).setAlpha(0.12).setScrollFactor(0).setDepth(-94.5);
  } else {
    // 판석 바닥 단면 → 지하 물 → 석순 · 수정 전경 · 불빛 웅덩이 · 가장자리 어둡게
    fl("h9u_water", mm("u_water", () => caveWater(640, Hh - WL + 2)), 1, WL, 2.0);
    fl("h9u_bank", mm("u_bank", () => rockBank(640, 46)), 1, gy - 8, 2.2);
    fl("h9u_front", mm("u_front", () => caveFront(640, 110)), 1.22, Hh - 110, 3);
    for (const x of [130, 520, 900, 1330, 1810]) sc.add.image(x, gy - 40, "vx_glow").setBlendMode(ADD).setTint(0xff8a40).setScale(9).setAlpha(0.1).setDepth(0.4);
    sc.add.image(W / 2, Hh / 2, tex("h9u_vig", mm("u_vig", () => vignette(W, Hh)))).setScrollFactor(0).setDepth(45);
  }
  // 화면 색 보정: 따뜻한 금빛 + 초록 채도 낮춤 + 부드러운 번짐 + 가장자리 어둡게 (ref08의 촉촉한 빛)
  try {
    const cam = sc.cameras.main;
    if (cam.postFX) {
      cam.postFX.clear();
      const cm = cam.postFX.addColorMatrix();
      cm.saturate(-0.05);
      cm.contrast(0.12, !0);
    }
  } catch (e) {}
  sc._moonIn = floor === "under" ? 1 : 0;
  out.pshadow = footShadow(sc, -100, gy + 1, 19.9);
  out.gy = gy;
  out.refl = refl;
  setDither(!0);
  return out;
}
export function hubParallax(sc, H) {
  if (!H) return;
  const sx = sc.cameras.main.scrollX;
  for (const l of H.layers) l.tilePositionX = sx * l.getData("f");
  for (const t of H.floor ?? []) t.tilePositionX = sx * t.getData("f");
  const ps = sc.player?.sprite;
  if (H.pshadow && ps) { const air = Math.max(0, (H.gy + 1 - ps.y) / 40); H.pshadow.setPosition(ps.x, H.gy + 1).setScale(1 - Math.min(0.5, air)).setAlpha(1 - Math.min(0.7, air)); }
}
