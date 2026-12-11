// 거점(갈림길 요새) 짓기: 넓이·도착 자리 · 건물·나무·물가 배치(buildHub) · 거점 시차 배경(hubParallax)
import { setDither } from "./bgart.js";
import { PAL, skyGold, hillsVillage, pineBand, leafTree, birch, houseArt, palisadeGate, groundBank, waterBank, waterPlants, groundProps, boulderArt, barrelB, crateB, hay, canvasOf as canvasP } from "./hubpaint.js";
import * as ZN from "./zones.js";
import { guildHouse, GH_PT } from "./guildpaint.js";
import { signArt } from "./hubsigns.js";
import { guildAlive } from "./guildhall.js";
import { CLOTH, seerTower, skyLift, boardArt, runeStone, signpost2, mineHead, smelter2, lumber2, tannery2, loom2, stonecut2, cart2, tent2, lamp2, fusionForge, tradingPost } from "./hubpaint2.js";

export const HUB_W = 4880; // 융합로 · 길드 자리만큼 넓힘 (2026-11-30) · 제작 거리 (2026-12-11)
// 돌아온 방향별로 설 자리 (문 바로 안쪽)
export const ARRIVE_X = { L: 200, R: 4680, U: 2760, D: 850 };


// ── 시설 배치 (왼쪽에서 오른쪽) ──
const dirName = (dx, dy) => { const z = ZN.cell(dx, dy); return z && z !== ZN.HUB_ID ? ZN.BY_ID[z.id ?? z]?.name ?? "" : ""; };

// ── 시설 그림 (이엉지붕 긴 집 계열) ──
const anvil = (B, x, g) => { for (let j = 0; j < 4; j++) for (let i = -9; i < 11; i++) B.put(x + i, g - 12 + j, j === 0 ? 0x9a9aa4 : 0x5a5a62); for (let j = 4; j < 9; j++) for (let i = -3; i < 4; i++) B.put(x + i, g - 12 + j, 0x4a4a52); for (let j = 9; j < 12; j++) for (let i = -6; i < 7; i++) B.put(x + i, g - 12 + j, 0x3a3a42); };
const armorStand = (B, x, g) => { for (let j = 0; j < 26; j++) B.put(x, g - j, 0x5a3e28); for (let j = 0; j < 14; j++) for (let i = -6; i <= 6; i++) Math.abs(i) < 6 - Math.max(0, j - 9) * 0.6 && B.put(x + i, g - 24 + j, i < -2 ? 0xd8dce4 : i < 3 ? 0xa8acb8 : 0x6a6e7a); for (let j = 0; j < 6; j++) for (let i = -3; i <= 3; i++) B.put(x + i, g - 31 + j, i < 0 ? 0xc8ccd4 : 0x8a8e9a); };
const dummyPost = (B, x, g) => { for (let j = 0; j < 30; j++) for (let i = 0; i < 3; i++) B.put(x + i - 1, g - j, i ? 0x5a3e28 : 0x7a5a3c); for (let i = -9; i <= 9; i++) for (let j = 0; j < 3; j++) B.put(x + i, g - 22 + j, j ? 0x5a3e28 : 0x7a5a3c); hay(B, x, g - 26, 12, 8); };
// 제작 거리 집 옆 꾸밈 (2026-12-11)
const chimney = (B, x, top, col) => { for (let y = top; y < top + 70; y++) for (let i = 0; i < 11; i++) B.put(x + i, y, (y + (i > 5 ? 3 : 0)) % 6 === 0 || i === 0 ? 0x4a443c : i < 5 ? col + 0x202020 : col); for (let i = -1; i < 12; i++) B.put(x + i, top, 0x34302a), B.put(x + i, top + 1, 0x4a443c); };
const stonePile = (B, x, g) => { for (const [dx, dy, w, h] of [[0, 0, 14, 9], [13, 0, 12, 8], [5, 9, 13, 8], [18, 8, 9, 7]]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) B.put(x + dx + i, g - dy - j, i === 0 || j === h - 1 || i === w - 1 ? 0x4a4a52 : j < 2 ? 0xb8b4aa : i > w - 4 ? 0x6e6a64 : 0x908c84); };
const sawHorse = (B, x, g) => { for (let j = 0; j < 16; j++) B.put(x + (j >> 1), g - j, 0x5a3e28), B.put(x + 22 - (j >> 1), g - j, 0x5a3e28); for (let i = 0; i < 26; i++) for (let j = 0; j < 6; j++) B.put(x - 2 + i, g - 20 + j, j === 0 ? 0xc89a62 : j === 5 ? 0x5a3e28 : i % 9 === 0 ? 0x8a6038 : 0xa87a48); for (let k = 0; k < 6; k++) B.put(x + 4 + k * 3, g - 1, 0xd8b078); };
const vat = (B, x, g, liq) => { for (let j = 0; j < 14; j++) for (let i = 0; i < 22; i++) B.put(x + i, g - j, j === 13 ? 0x3a2a1a : i === 0 || i === 21 ? 0x3a2a1a : j === 4 || j === 10 ? 0x5a5a62 : i % 4 === 0 ? 0x5a3e28 : 0x7a5636); for (let i = 1; i < 21; i++) B.put(x + i, g - 13, liq), B.put(x + i, g - 12, liq - 0x101010); };
const clothLine = (B, x, g) => { for (let j = 0; j < 34; j++) B.put(x, g - j, 0x5a3e28), B.put(x + 30, g - j, 0x5a3e28); for (let i = 0; i < 31; i++) B.put(x + i, g - 33 + Math.round(Math.sin((i / 30) * Math.PI) * 2), 0x8a7a62); for (const [dx, c] of [[3, 0xa8342a], [12, 0xd8c8a0], [21, 0x3a5a8a]]) for (let j = 0; j < 14; j++) for (let i = 0; i < 7; i++) B.put(x + dx + i, g - 30 + j, j === 0 ? c - 0x202020 : (i + j) % 5 === 0 ? c - 0x141414 : c); };
const herbEaves = (B, cx, y, w) => { for (let k = 0; k < 7; k++) { const x = cx - w / 2 + 12 + k * ((w - 24) / 6), c = [0x5a8a34, 0x7a9a3a, 0x8a6a9a, 0x4a7a3a][k % 4]; B.put(Math.round(x), y, 0x8a7a62); for (let j = 1; j < 9; j++) for (let i = -2; i <= 2; i++) Math.abs(i) <= 2 - (j < 3 ? 1 : 0) && B.put(Math.round(x) + i, y + j, (i + j) % 3 === 0 ? c - 0x181818 : c); } };
const cauldron = (B, x, g, liq) => { for (let j = 0; j < 14; j++) { const r = 11 - Math.max(0, j - 8) * 1.2; for (let i = -Math.round(r); i <= r; i++) B.put(x + i, g - 3 - j, j === 13 ? 0x5a5a62 : i < -r + 2 ? 0x4a4a52 : i > r - 3 ? 0x1e1e24 : 0x2e2e36); } for (let i = -10; i <= 10; i++) B.put(x + i, g - 16, liq), B.put(x + i, g - 15, liq - 0x182018); for (const i of [-8, 8]) for (let j = 0; j < 3; j++) B.put(x + i, g - j, 0x2a2a30); for (let i = -6; i <= 6; i++) B.put(x + i, g - 1, i % 2 ? 0xff7a20 : 0xffc040); };
const hearthPot = (B, x, g) => { for (let j = 0; j < 12; j++) for (let i = -16; i <= 16; i++) Math.abs(i) > 12 - (j > 8 ? 3 : 0) && B.put(x + i, g - j, (i + j) % 4 === 0 ? 0x5a5650 : 0x7a766c); for (let j = 0; j < 30; j++) B.put(x - 14, g - 12 - j, 0x3a3a42), B.put(x + 14, g - 12 - j, 0x3a3a42); for (let i = -14; i <= 14; i++) B.put(x + i, g - 42, 0x3a3a42); for (let j = 0; j < 9; j++) B.put(x, g - 41 + j, 0x6a6a74); cauldron(B, x, g - 10, 0xb88a4a); for (let i = -9; i <= 9; i++) for (let j = 0; j < 4; j++) B.put(x + i, g - 1 - j, (i * 7 + j * 3) % 5 < 2 ? 0xffc040 : 0xff6a20); };
function FAC5() {
  // 2026-11-29 다시 배치 (쓰기 편하게): 왼쪽 = 사는 곳 묶음 · 가운데 = 운명의 비석 광장(도착) · 오른쪽 = 돌아와서 바로 쓰는 곳(판매소 → 창고 → 융합로)
  return [
    { id: "exitL", name: `◀ ${dirName(-1, 0)}`, x: 100, art: () => palisadeGate(0x3a7a44), exit: "L" },
    { id: "dojo", name: "무술 도장", x: 350, art: () => houseArt({ w: 190, wallH: 32, roofH: 58, seed: 8, beams: !0, windows: [-56, 56], extra: (B, L, cx, g) => { dummyPost(B, cx - 104, g), dummyPost(B, cx - 120, g); } }), npc: ["npc_trainer", 40, !0], dummy: -140, sign: [88, -1] },
    { id: "lab", name: "마법사 탑", x: 580, art: seerTower, npc: ["npc_mage", 44, !0] },
    { id: "exitD", name: `▼ ${dirName(0, 1)}`, x: 800, art: mineHead, exit: "D" },
    { id: "forge", name: "대장간", x: 1020, art: () => houseArt({ w: 160, wallH: 32, roofH: 50, seed: 4, lit: 0xff7a20, doorDX: -30, windows: [40], extra: (B, L, cx, g) => { anvil(B, cx + 10, g); for (let y = g - 110; y < g - 30; y++) for (let i = 0; i < 12; i++) B.put(cx + 46 + i, y, (y + (i > 5 ? 3 : 0)) % 6 === 0 || i === 0 ? 0x5e5850 : i < 6 ? 0xa8a090 : 0x847c70); L.push([cx - 30, g - 14, 30, 0xff8030]); } }), npc: ["npc_smith", 24, !0], sign: [-84, 1] },
    { id: "armory", name: "갑옷 공방", x: 1240, art: () => houseArt({ w: 160, wallH: 30, roofH: 52, seed: 6, beams: !0, windows: [-40, 40], extra: (B, L, cx, g) => { armorStand(B, cx + 74, g), armorStand(B, cx + 90, g); } }), npc: ["npc_armorer", -36, !0], sign: [-92, 1] },
    { id: "destiny", name: "운명의 비석", x: 1440, art: runeStone },
    { id: "plaza", x: 1572, art: signpost2 },
    // 모험가 길드 (2026-11-30): 문으로 들어가면 홀 실내
    { id: "guild", name: "모험가 길드", x: 1826, art: guildHouse },
    { id: "market", name: "판매소", x: 2132, art: tradingPost, npc: ["npc_trader", -40, !0] },
    { id: "wardrobe", name: "창고", x: 2344, art: () => houseArt({ w: 150, wallH: 30, roofH: 54, beams: !0, windows: [-46], seed: 2, extra: (B, L, cx, g) => { barrelB(B, cx + 62, g), barrelB(B, cx + 76, g), crateB(B, cx - 84, g), crateB(B, cx - 72, g, 10), crateB(B, cx - 80, g - 12, 9); } }), npc: ["npc_quarter", 46, !0], sign: [88, -1] },
    // 융합로 (2026-11-29): 융합은 거점 융합로에서만
    { id: "fuse", name: "융합로", x: 2550, art: fusionForge },
    { id: "exitU", name: `▲ ${dirName(0, -1)}`, x: 2800, art: skyLift, exit: "U" },
    { id: "board", name: "기록 게시판", x: 3040, art: boardArt, npc: ["npc_scribe", -66, !1] },
    // 제작 거리 (2026-12-11): 정제 다섯 + 약방 + 부엌 화덕 — 집 옆에 작업장 소품
    { id: "smelt", name: "제련소", x: 3290, art: () => houseArt({ w: 130, wallH: 32, roofH: 50, seed: 21, lit: 0xff6a20, doorDX: -24, windows: [34], extra: (B, L, cx, g) => { chimney(B, cx + 40, g - 108, 0x5e5850); L.push([cx - 24, g - 14, 26, 0xff7020]); } }), prop: [smelter2, 104], npc: ["npc_smith", -48, !1], sign: [-80, -1] },
    { id: "mason", name: "석공장", x: 3510, art: () => houseArt({ w: 120, wallH: 30, roofH: 48, seed: 22, beams: !0, windows: [-30], extra: (B, L, cx, g) => stonePile(B, cx - 66, g) }), prop: [stonecut2, 100], npc: ["npc_trainer", 40, !0], sign: [-74, -1] },
    { id: "lumber", name: "제재소", x: 3730, art: () => houseArt({ w: 124, wallH: 30, roofH: 52, seed: 23, beams: !0, windows: [32], extra: (B, L, cx, g) => sawHorse(B, cx - 70, g) }), prop: [lumber2, 112], npc: ["npc_quarter", -36, !1], sign: [-76, -1] },
    { id: "tan", name: "무두질터", x: 3960, art: () => houseArt({ w: 118, wallH: 28, roofH: 50, seed: 24, windows: [-28], extra: (B, L, cx, g) => vat(B, cx - 64, g, 0x6a4a2a) }), prop: [tannery2, 100], npc: ["npc_barkeep", 34, !0], sign: [-72, -1] },
    { id: "loom", name: "베틀", x: 4180, art: () => houseArt({ w: 118, wallH: 30, roofH: 50, seed: 25, beams: !0, windows: [-30, 30], extra: (B, L, cx, g) => clothLine(B, cx - 70, g) }), prop: [loom2, 98], npc: ["npc_clerk", -40, !1], sign: [-72, -1] },
    { id: "apoth", name: "약방", x: 4400, art: () => houseArt({ w: 128, wallH: 30, roofH: 54, seed: 26, lit: 0x9ae070, windows: [-34, 34], extra: (B, L, cx, g) => { herbEaves(B, cx, g - 62, 128); cauldron(B, cx + 84, g, 0x5aa040); L.push([cx + 84, g - 12, 18, 0x9ae070]); } }), npc: ["npc_apprais", -20, !1], sign: [-78, -1] },
    { id: "kitchen", name: "부엌 화덕", x: 4610, art: () => houseArt({ w: 120, wallH: 30, roofH: 50, seed: 27, lit: 0xffa040, windows: [-30], extra: (B, L, cx, g) => { chimney(B, cx + 30, g - 104, 0x6a5c50); hearthPot(B, cx + 80, g); L.push([cx + 80, g - 6, 22, 0xff8030]); } }), npc: ["npc_barkeep", 34, !0], sign: [-74, -1] },
    { id: "exitR", name: `▶ ${dirName(1, 0)}`, x: 4790, art: () => palisadeGate(0xb87a30), exit: "R" },
  ];
}

// 발밑 접지 그림자 (사람이 땅에 서 있게 보이도록: 넓고 옅은 타원 + 좁고 짙은 심)
function footShadow(sc, x, y, depth) {
  const g = sc.add.graphics().setDepth(depth);
  g.fillStyle(0x140c06, 0.22).fillEllipse(0, 0, 22, 5);
  g.fillStyle(0x140c06, 0.28).fillEllipse(0, 0, 12, 3);
  return g.setPosition(x, y);
}
// 그림은 한 번만 그린다 (길드 홀을 드나들 때 거점을 다시 짜므로)
const MEMO = new Map();
const mm = (k, fn) => (MEMO.has(k) || MEMO.set(k, fn()), MEMO.get(k));
export function buildHub(sc, R, gy) {
  // 레퍼런스 ref08 기준: 역광 하늘 · 구릉 마을 · 침엽수 띠 · 잎 뭉치 나무 · 이엉지붕 긴 집 · 흙 단면 · 비치는 물 · 물풀 전경
  setDither(!1);
  const { GAME_W: W, GAME_H: Hh, Phaser } = R;
  const ADD = Phaser.BlendModes.ADD;
  const tex = (key, canvas) => (sc.textures.exists(key) || sc.textures.addCanvas(key, canvas), key);
  const SUN = [130, 118];
  sc.add.image(W / 2, Hh / 2, tex("h7_sky", mm("sky", () => skyGold(W, Hh, SUN)))).setScrollFactor(0).setDepth(-100);
  const layers = [];
  const lay = (key, cv, f, y, d) => { const t = sc.add.tileSprite(W / 2, y, W, cv.height, tex(key, cv)).setOrigin(0.5, 1).setScrollFactor(0).setDepth(d); t.setData("f", f); layers.push(t); return t; };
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
  const glow = (x, y, s, col = 0xffb050, a = 0.5) => {
    const g = sc.add.image(x, y, "vx_glow").setBlendMode(ADD).setTint(col).setAlpha(a).setScale(s / 24).setDepth(7);
    sc.tweens.add({ targets: g, alpha: a * 0.6, duration: 900 + Math.random() * 900, yoyo: !0, repeat: -1, ease: "Sine.easeInOut" });
  };
  const WL = gy + 30, refl = [];
  const shadows = sc.add.graphics().setDepth(2.3);
  const place = (key, p, x, depth = 1, rf = 0.28) => {
    sc.add.image(x, gy + 1, tex(key, p.c)).setOrigin(0.5, 1).setDepth(depth);
    rf && refl.push(sc.add.image(x, WL + 22, key).setOrigin(0.5, 0).setFlipY(!0).setAlpha(rf).setTint(0x7a8a84).setDepth(2.05));
    const w = p.w * 0.75, x0 = x - w / 2;
    for (let i = 0; i < 4; i++) shadows.fillStyle(0x1a1208, 0.09).fillRect(x0 + i * 3, gy - 1, w - i * 6, 2 + i * 0.5);
    const ox = x - p.w / 2, oy = gy + 1 - p.h;
    for (const [lx, ly, s, col] of p.lights ?? []) glow(ox + lx, oy + ly, s * 1.7, col ?? 0xffb050, 0.55);
    return { ox, oy, w: p.w, h: p.h };
  };
  const out = { facilities: [], layers, street: null, floor: [], ext: [], VY: gy - 170 };
  // 큰 나무 (가을 노랑 · 올리브 · 자작) — 한 화면에 한두 그루, 사이로 구릉이 보이게
  for (const [k, p, x] of [["h7_t1", leafTree(PAL.autumn, 1, 1), 210], ["h7_t2", leafTree(PAL.olive, 4, 1.05), 750], ["h7_t3", birch(PAL.olive, 7, 1), 1010], ["h7_t4", leafTree(PAL.autumn, 9, 0.95), 1590], ["h7_t5", leafTree(PAL.olive, 12, 1.1), 2710], ["h7_t6", birch(PAL.autumn, 15, 0.95), 2970]]) place(k, p, x, 0.7, 0.22);
  // 큰 바위 무더기 (건물 뒤)
  for (const [k, w, h, x, sd] of [["h7_rock1", 70, 44, 150, 1], ["h7_rock2", 56, 34, 1450, 2], ["h7_rock3", 80, 50, 2755, 3], ["h7_rock4", 46, 28, 790, 4]]) place(k, boulderArt(w, h, sd), x, 0.65, 0.2);
  // 천막 (붉은 물결 장식) · 제작 작업장 · 짚더미
  for (const [k, p, x] of [["h8_tent1", tent2(80, 70, CLOTH.red), 228]]) place(k, p, x, 0.8);
  for (const [k, p, x] of [["h8_cart", cart2(), 2980], ["h8_cart2", cart2(), 3400]]) place(k, mm(k, () => p), x, 1.4, 0.2);
  for (const f of FAC5()) {
    const p = mm(f.id, f.art);
    const { ox, oy } = place("h8_" + f.id, p, f.x, f.exit ? 1.2 : 1);
    f.prop && place("h8p_" + f.id, mm("p_" + f.id, f.prop[0]), f.x + f.prop[1], 1.4, 0.2);
    if (f.id === "smelt" || f.id === "kitchen") sc.add.particles(ox + p.w / 2 + (f.id === "smelt" ? 46 : 36), oy + 8, "hub_smoke", { speedY: { min: -24, max: -10 }, speedX: { min: 3, max: 10 }, lifespan: 3200, frequency: 300, alpha: { start: 0.42, end: 0 }, scale: { start: 0.5, end: 1.8 } }).setDepth(0);
    if (f.id === "kitchen" || f.id === "apoth") sc.add.particles(f.x + (f.id === "apoth" ? 84 : 80), gy - 22, "hub_smoke", { x: { min: -4, max: 4 }, speedY: { min: -18, max: -8 }, lifespan: 1800, frequency: 420, alpha: { start: 0.3, end: 0 }, scale: { start: 0.25, end: 0.9 }, tint: f.id === "apoth" ? 0xc8f0b0 : 0xffffff }).setDepth(7.6);
    if (f.id === "forge") {
      sc.add.particles(ox + p.w / 2 + 52, oy + 30, "hub_smoke", { speedY: { min: -26, max: -12 }, speedX: { min: 4, max: 12 }, lifespan: 3600, frequency: 240, alpha: { start: 0.5, end: 0 }, scale: { start: 0.6, end: 2 } }).setDepth(0);
      sc.add.particles(ox + p.w / 2 - 30, gy - 16, "vx_px", { x: { min: -10, max: 10 }, speedY: { min: -70, max: -30 }, lifespan: 1100, frequency: 70, tint: [0xffd060, 0xff7020], blendMode: ADD }).setDepth(8);
    }
    if (f.id === "guild") guildAlive(sc, ADD, ox, oy, GH_PT);
    if (f.id === "fuse") {
      sc.add.particles(ox + 104, oy + 0, "hub_smoke", { speedY: { min: -24, max: -10 }, speedX: { min: 2, max: 10 }, lifespan: 3400, frequency: 280, alpha: { start: 0.45, end: 0 }, scale: { start: 0.5, end: 1.8 } }).setDepth(0);
      sc.add.particles(f.x, gy - 18, "vx_px", { x: { min: -12, max: 12 }, speedY: { min: -60, max: -24 }, lifespan: 1000, frequency: 80, tint: [0xffd060, 0xff7020], blendMode: ADD }).setDepth(8);
      sc.add.particles(f.x, oy + 79, "vx_px", { x: { min: -10, max: 10 }, y: { min: -8, max: 8 }, speedY: { min: -22, max: -8 }, lifespan: 1600, frequency: 150, tint: [0x8ad0f0, 0xe0f6ff], blendMode: ADD }).setDepth(8);
    }
    if (f.id === "destiny") sc.add.particles(f.x, oy + 110, "vx_px", { x: { min: -22, max: 22 }, y: { min: -60, max: 40 }, speedY: { min: -30, max: -12 }, lifespan: 1800, frequency: 120, tint: [0xffd060, 0xfff0b0], blendMode: ADD }).setDepth(8);
    if (f.exit === "D") sc.add.particles(f.x, gy - 8, "vx_px", { x: { min: -18, max: 18 }, speedY: { min: -40, max: -16 }, lifespan: 1400, frequency: 90, tint: [0xff8040, 0xffc060], blendMode: ADD }).setDepth(8);
    if (f.exit === "U") sc.add.particles(f.x + 20, gy - 60, "vx_soft", { x: { min: -14, max: 14 }, speedY: { min: -60, max: -30 }, lifespan: 2200, frequency: 140, scale: { start: 0.25, end: 0 }, tint: [0xfff0d0, 0xffffff], blendMode: ADD }).setDepth(8);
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
    f.name && out.facilities.push({ id: f.id, name: f.name, x: f.x, labelY: oy, dummyX: f.dummy ? f.x + f.dummy : null, exit: f.exit, signGlow });
  }
  const lampXs = [478, 912, 1346, 1612, 2248, 2442, 2940, 3170, 3620, 4070, 4505];
  for (const x of lampXs) place("h8_lantern", lamp2(), x, 3, 0.25);
  // 땅선 소품 (덤불 · 들꽃 · 풀포기 · 돌 · 버섯 · 울타리) — 출구 앞은 비운다
  sc.add.image(0, gy + 1, tex("h7_props", mm("props", () => groundProps(HUB_W, 40, [[30, 170], [765, 835], [1810, 1850], [2765, 2835], [3150, 4700]])))).setOrigin(0, 1).setDepth(2.4);
  // 전경: 흙 단면(땅선 = 캔버스 8번 줄) → 비치는 물 → 물풀 (물풀은 더 빠르게 흐른다)
  const fl = (key, cv, f, y, d) => { const t = sc.add.tileSprite(W / 2, y, W, cv.height, tex(key, cv)).setOrigin(0.5, 0).setScrollFactor(0).setDepth(d); t.setData("f", f), out.floor.push(t); return t; };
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
  sc._moonIn = 0;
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
